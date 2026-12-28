-- 외부 캘린더 연결 오류 알림(2026-12-28) — 연동이 끊기면 '다시 로그인해 주세요' 를 앱 알림 + 휴대폰 푸시로.
--   ① 계정 끊김(비밀번호 변경·권한 취소): 10분 넘게 간격을 두고 두 번 연속 실패했을 때(동기화 15분마다) 한 번
--   ② 계정은 살아 있는데 하루 넘게 일정을 못 읽음(또는 그쪽 캘린더가 지워짐): 한 번
--   ③ 휴대폰 캘린더 자동 연동의 접근 권한이 꺼짐: 한 번
--   다시 연결되면 표시를 지워, 다음에 또 끊기면 다시 알린다. 앱 알림은 이 함수가 넣고 푸시는 Edge Function ext-alert.
alter table public.ext_accounts add column if not exists revoked_at timestamptz;
alter table public.ext_accounts add column if not exists alerted_at timestamptz;
alter table public.ext_cal_links add column if not exists alerted_at timestamptz;

update public.ext_accounts set revoked_at = now() where status = 'revoked' and revoked_at is null;

create or replace function app_private.ext_account_mark() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'revoked' then
    if old.status is distinct from 'revoked' then
      new.revoked_at := now();
      new.alerted_at := null;
    end if;
  else
    new.revoked_at := null;
    new.alerted_at := null;
  end if;
  return new;
end $$;
drop trigger if exists ext_accounts_mark on public.ext_accounts;
create trigger ext_accounts_mark before update of status on public.ext_accounts
  for each row execute function app_private.ext_account_mark();

create or replace function app_private.ext_link_mark() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.last_error is null then new.alerted_at := null; end if;
  -- 잠깐 막혔다가 다시 읽혔으면 '연결 끊김' 표시도 저절로 풀린다(예전엔 다시 로그인할 때까지 남았음)
  if new.account_id is not null and new.last_error is null and new.last_synced_at is distinct from old.last_synced_at then
    update public.ext_accounts set status = 'ok', last_error = null
      where id = new.account_id and status = 'revoked';
  end if;
  return new;
end $$;
drop trigger if exists ext_cal_links_mark on public.ext_cal_links;
create trigger ext_cal_links_mark before update on public.ext_cal_links
  for each row execute function app_private.ext_link_mark();

-- 알릴 것을 찾아 표시하고 앱 알림을 넣는다. 돌려주는 값 = 푸시로 보낼 목록
create or replace function app_private.ext_alert_claim() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r record; v_items jsonb := '[]'::jsonb; v_room uuid; v_name text; v_title text; v_body text;
begin
  for r in
    select 'login' as why, a.user_id, a.id as account_id, a.server, null::text as err
      from public.ext_accounts a
      where a.status = 'revoked' and a.alerted_at is null
        and a.updated_at >= a.revoked_at + interval '10 minutes'
        and exists (select 1 from public.ext_cal_links l where l.account_id = a.id and l.enabled)
    union all
    select 'read', a.user_id, a.id, a.server, max(l.last_error)
      from public.ext_cal_links l join public.ext_accounts a on a.id = l.account_id
      where a.status = 'ok' and l.enabled and l.last_error is not null and l.alerted_at is null
        and coalesce(l.last_synced_at, l.created_at) < now() - interval '24 hours'
      group by a.user_id, a.id, a.server
    union all
    select 'phone', l.user_id, null, 'phone', max(l.last_error)
      from public.ext_cal_links l
      where l.provider = 'device' and l.mode = 'sync' and l.enabled and l.alerted_at is null
        and l.last_error = '휴대폰 캘린더 접근 권한이 꺼져 있어요'
      group by l.user_id
  loop
    v_name := case r.server when 'naver' then '네이버' when 'icloud' then 'iCloud' when 'google' then '구글' else '휴대폰' end;
    if r.why = 'login' then
      v_title := v_name || ' 캘린더 연결이 끊겼어요';
      v_body := '오류가 생겼어요. 다시 로그인해 주세요.';
      update public.ext_accounts set alerted_at = now() where id = r.account_id;
    elsif r.why = 'read' then
      if r.err like '%찾을 수 없어요%' then
        v_title := v_name || ' 캘린더를 찾을 수 없어요';
        v_body := '눌러서 캘린더를 다시 골라 주세요.';
      else
        v_title := v_name || ' 캘린더에 오류가 생겼어요';
        v_body := '하루 넘게 못 가져왔어요. 다시 로그인해 주세요.';
      end if;
      update public.ext_cal_links set alerted_at = now()
        where account_id = r.account_id and enabled and last_error is not null and alerted_at is null
          and coalesce(last_synced_at, created_at) < now() - interval '24 hours';
    else
      v_title := '휴대폰 캘린더 연동이 멈췄어요';
      v_body := '휴대폰 설정에서 캘린더 접근을 켜 주세요.';
      update public.ext_cal_links set alerted_at = now()
        where user_id = r.user_id and provider = 'device' and mode = 'sync' and enabled and alerted_at is null
          and last_error = '휴대폰 캘린더 접근 권한이 꺼져 있어요';
    end if;
    -- 옛 앱은 이 알림을 모르니 누르면 연동한 방으로 가게 방을 적어 둔다(새 앱·웹은 '캘린더 연동' 화면)
    v_room := null;
    select l.room_id into v_room from public.ext_cal_links l
      join public.members m on m.room_id = l.room_id and m.user_id = l.user_id
      where l.user_id = r.user_id and l.enabled
        and ((r.account_id is not null and l.account_id = r.account_id) or (r.account_id is null and l.provider = 'device'))
      order by l.created_at limit 1;
    insert into public.notifications (user_id, title, body, type, room_id, read)
      values (r.user_id, v_title, v_body, 'ext_error', v_room, false);
    -- 모든 방의 알림을 끈 사람에겐 휴대폰 푸시를 보내지 않는다(앱 알림 목록에는 남음)
    if exists (select 1 from public.members m where m.user_id = r.user_id and m.notifications_enabled is not false) then
      v_items := v_items || jsonb_build_object('user_id', r.user_id, 'title', v_title, 'body', v_body,
        'url', '/?' || case when v_room is null then '' else 'room=' || v_room || '&' end || 'open=ext',
        'tag', 'ext-error-' || r.server);
    end if;
  end loop;
  return v_items;
end $$;

create or replace function app_private.ext_alert_run() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_items jsonb := app_private.ext_alert_claim();
begin
  if jsonb_array_length(v_items) > 0 then
    perform net.http_post(
      url := 'https://bgqzkkaslqchbovzrkao.supabase.co/functions/v1/ext-alert',
      headers := jsonb_build_object('Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')),
      body := jsonb_build_object('items', v_items),
      timeout_milliseconds := 30000);
  end if;
  return jsonb_array_length(v_items);
end $$;

revoke all on function app_private.ext_account_mark(), app_private.ext_link_mark(), app_private.ext_alert_claim(), app_private.ext_alert_run()
  from public, anon, authenticated;

-- 동기화(3·18·33·48분) 5분 뒤
select cron.schedule('ext-alert', '8-59/15 * * * *', 'select app_private.ext_alert_run()');
