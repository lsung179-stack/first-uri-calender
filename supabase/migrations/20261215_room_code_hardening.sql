-- 2026-12-15 방 코드·방 나가기 보안 점검 후속
-- ① 초대 코드 맞히기: 계정당 하루 60번 상한 + 로그인 안 한 조회 전체 15분 1000번 상한
--    (x-forwarded-for 첫 칸은 보내는 쪽이 꾸밀 수 있어 IP 별 상한만으론 못 막는다)
-- ② 내보내진·나간 사람이 남은 함께 일정 줄로 그 방 일정을 지우지 못하게(delete_shared_event_rows)
-- ③ 일정 수정은 지금 멤버인 방에서만, 다른 방으로 옮길 때도 내 방으로만(제한 정책)
-- ④ 멤버 줄이 지워지면 그 방 입장 허가(24시간)도 함께 지움 — 내보낸 직후 코드 조회 없이 다시 들어오기 차단
-- 되돌리기: 맨 아래 주석

-- ①
create or replace function public.lookup_room_by_code(invite_code text, p_by uuid default null)
returns table(id uuid, name text, code text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ip text;
  v_key text;
  v_lim int;
  v_found boolean;
begin
  if v_uid is not null then
    v_key := 'u:' || v_uid::text; v_lim := 20;
    if (select count(*) from app_private.room_code_misses m where m.k = v_key and m.at > now() - interval '1 day') >= 60 then
      return;
    end if;
  else
    begin
      v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
    exception when others then v_ip := '';
    end;
    v_key := 'ip:' || coalesce(nullif(trim(v_ip), ''), 'unknown'); v_lim := 200;
    if (select count(*) from app_private.room_code_misses m where m.k like 'ip:%' and m.at > now() - interval '15 minutes') >= 1000 then
      return;
    end if;
  end if;
  if (select count(*) from app_private.room_code_misses m where m.k = v_key and m.at > now() - interval '15 minutes') >= v_lim then
    return;
  end if;

  select exists(select 1 from public.rooms r where r.code = invite_code) into v_found;
  if not v_found then
    insert into app_private.room_code_misses(k, at) values (v_key, now());
    delete from app_private.room_code_misses m where m.k = v_key and m.at < now() - interval '1 day';
    return;
  end if;

  return query
    select case when v_uid is null then null::uuid else r.id end, r.name, r.code, r.created_at
    from public.rooms r where r.code = invite_code limit 1;
  if v_uid is not null then
    insert into app_private.room_join_grants(user_id, room_id, created_at, invited_by)
      select v_uid, r.id, now(), case when p_by is distinct from v_uid then p_by end
      from public.rooms r where r.code = invite_code limit 1
      on conflict (user_id, room_id) do update
        set created_at = excluded.created_at,
            invited_by = coalesce(excluded.invited_by, app_private.room_join_grants.invited_by);
  end if;
end $$;

-- ②
create or replace function public.delete_shared_event_rows(p_shared_id uuid, p_user_ids uuid[] default null)
returns integer language plpgsql security definer set search_path = public as $$
declare
  deleted_count integer;
begin
  -- 호출자가 그 함께 일정의 참여자이고, 지금도 그 방 멤버인지
  if not exists (
    select 1 from public.events e
    where e.shared_id = p_shared_id and e.user_id = auth.uid()
      and e.room_id in (select public.get_my_room_ids())
  ) then
    raise exception 'permission denied: not a member of this shared event';
  end if;

  if p_user_ids is null then
    delete from public.events
    where shared_id = p_shared_id and room_id in (select public.get_my_room_ids());
  else
    delete from public.events
    where shared_id = p_shared_id and user_id = any(p_user_ids)
      and room_id in (select public.get_my_room_ids());
  end if;

  get diagnostics deleted_count = row_count;
  return deleted_count;
end $$;

-- ③
drop policy if exists events_update_room_member on public.events;
create policy events_update_room_member on public.events as restrictive for update to authenticated
  using (room_id in (select public.get_my_room_ids()) or auth.uid() = '3bc13a8b-618d-4d47-abea-1eec4d682ec0'::uuid)
  with check (room_id in (select public.get_my_room_ids()) or auth.uid() = '3bc13a8b-618d-4d47-abea-1eec4d682ec0'::uuid);

-- ④
create or replace function app_private.drop_join_grant_on_leave()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.user_id is not null then
    delete from app_private.room_join_grants g where g.user_id = old.user_id and g.room_id = old.room_id;
  end if;
  return old;
end $$;
revoke execute on function app_private.drop_join_grant_on_leave() from public, anon, authenticated;
drop trigger if exists members_drop_join_grant on public.members;
create trigger members_drop_join_grant after delete on public.members
  for each row execute function app_private.drop_join_grant_on_leave();

-- 되돌리기:
--   drop trigger members_drop_join_grant on public.members; drop function app_private.drop_join_grant_on_leave();
--   drop policy events_update_room_member on public.events;
--   delete_shared_event_rows / lookup_room_by_code 는 이 파일 이전 정의(CLAUDE-LOG 2026-12-15 항목)로 다시 create or replace
