-- 2026-12-01 보안 대비 (사용자 "초대 코드 마구 넣어보기 막고 해킹에 대한 위험의 점검과 대비도 해줘")
-- 사용자 데이터(일정·할 일 등)는 고치거나 지우지 않는다 — 앞으로의 동작만 바꾼다.

-- ① 초대 코드 맞히기 막기: 틀린 코드가 15분에 20번(로그인 계정별) / 200번(로그인 없이 같은 접속 주소별)을
--    넘으면 잠시 '못 찾음'. 맞는 코드를 넣는 보통 사용자는 영향 없음.
create table if not exists app_private.room_code_misses(
  k text not null,
  at timestamptz not null default now()
);
create index if not exists room_code_misses_k_at on app_private.room_code_misses(k, at);

create or replace function public.lookup_room_by_code(invite_code text, p_by uuid default null::uuid)
 returns table(id uuid, name text, code text, created_at timestamp with time zone)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_ip text;
  v_key text;
  v_lim int;
  v_found boolean;
begin
  if v_uid is not null then
    v_key := 'u:' || v_uid::text; v_lim := 20;
  else
    begin
      v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
    exception when others then v_ip := '';
    end;
    v_key := 'ip:' || coalesce(nullif(trim(v_ip), ''), 'unknown'); v_lim := 200;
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
end $function$;

-- 보안 감시(sec-watch)가 읽는 틀린 코드 통계 — 서버(service_role)만
create or replace function public.sec_code_miss_stats()
 returns table(total bigint, top bigint)
 language sql security definer set search_path = public
as $$
  select (select count(*) from app_private.room_code_misses where at > now() - interval '1 hour'),
         coalesce((select max(c) from (select count(*) c from app_private.room_code_misses
                    where at > now() - interval '1 hour' group by k) x), 0)
$$;
revoke execute on function public.sec_code_miss_stats() from public, anon, authenticated;
grant execute on function public.sec_code_miss_stats() to service_role;

-- 오래된 틀린 코드 기록 정리(하루 한 번)
select cron.unschedule('room-code-misses-cleanup') where exists (select 1 from cron.job where jobname = 'room-code-misses-cleanup');
select cron.schedule('room-code-misses-cleanup', '41 19 * * *',
  $$delete from app_private.room_code_misses where at < now() - interval '2 days'$$);

-- ② D-day 의 연결 일정(event_id)은 같은 방 일정만 — 다른 방 일정 id 를 붙여 제목·날짜를 엿보는 것 막기
--    (2026-12-01 어긋난 기존 행 0개 확인)
create or replace function app_private.anniv_event_same_room() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.event_id is not null and (tg_op = 'INSERT' or new.event_id is distinct from old.event_id or new.room_id is distinct from old.room_id) then
    if not exists (select 1 from public.events e where e.id = new.event_id and e.room_id = new.room_id) then
      raise exception 'linked event must be in the same room';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists anniversaries_event_same_room on public.anniversaries;
create trigger anniversaries_event_same_room before insert or update of event_id, room_id on public.anniversaries
  for each row execute function app_private.anniv_event_same_room();

-- ③ 할 일 '완료한 사람'(done_by)은 완료 처리한 본인으로 — 다른 사람 이름으로 완료 표시 막기(서버 작업은 그대로)
create or replace function app_private.todos_done_by_self() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.done_by is not null
     and (tg_op = 'INSERT' or new.done_by is distinct from old.done_by) then
    new.done_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists todos_done_by_self on public.todos;
create trigger todos_done_by_self before insert or update of done_by on public.todos
  for each row execute function app_private.todos_done_by_self();

-- ④ 보안 감시 1시간마다(Edge Function sec-watch → 이상하면 관리자 휴대폰으로 바로 알림)
select cron.unschedule('sec-watch') where exists (select 1 from cron.job where jobname = 'sec-watch');
select cron.schedule('sec-watch', '7 * * * *', $$
  select net.http_post(
    url := 'https://bgqzkkaslqchbovzrkao.supabase.co/functions/v1/sec-watch',
    headers := jsonb_build_object('Content-Type','application/json',
      'Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='service_role_key')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$$);
