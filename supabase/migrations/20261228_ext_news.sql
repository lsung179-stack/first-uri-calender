-- 캘린더 연동으로 새 일정이 들어오면 알림(2026-12-28) — 자동 연동(mode='sync')만, '캘린더 불러오기'(한 번 가져오기)는 제외.
--   · 바깥 일정(ext_event_id)마다 한 번. 반복 일정의 다음 회차, 수정·이동, 1년 창 끝으로 새로 들어온 옛 일정은 알리지 않는다.
--   · 휴대폰이 일정 번호를 바꿔 다시 넣는 경우(제목·날짜·시간이 이미 본 것과 같음)도 알리지 않는다.
--   · 한꺼번에 들어오면 한 건으로 묶고, 같은 캘린더를 여러 방에 이어 두었어도 한 사람에게 한 번.
--   · 받는 사람 = 그 방의 실제 멤버(연동한 사람 포함), 방 알림을 끈 사람 제외, '일정' 알림을 끈 사람은 푸시만 제외.
--   · 처음 연결할 때(10분 안)는 연동한 사람 말고 다른 멤버에게 '○○님이 네이버 캘린더를 연동했어요' 한 건.
create table if not exists app_private.ext_seen (
  link_id uuid not null references public.ext_cal_links(id) on delete cascade,
  ext_event_id text not null,
  first_seen timestamptz not null default now(),
  sig text,
  notified_at timestamptz,
  primary key (link_id, ext_event_id)
);
create index if not exists ext_seen_pending on app_private.ext_seen (first_seen) where notified_at is null;
alter table app_private.ext_seen enable row level security;
revoke all on app_private.ext_seen from public, anon, authenticated;

create or replace function app_private.ext_seen_add() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into app_private.ext_seen (link_id, ext_event_id, notified_at)
    select new.link_id, new.ext_event_id, case when l.mode = 'sync' then null else now() end
      from public.ext_cal_links l where l.id = new.link_id
    on conflict do nothing;
  return null;
end $$;
drop trigger if exists ext_event_map_seen on public.ext_event_map;
create trigger ext_event_map_seen after insert on public.ext_event_map
  for each row execute function app_private.ext_seen_add();

-- 이미 들어와 있는 일정은 알린 것으로
insert into app_private.ext_seen (link_id, ext_event_id, sig, notified_at)
  select m.link_id, m.ext_event_id, min(e.date::text || '|' || coalesce(e.time, '') || '|' || coalesce(e.title, '')), now()
    from public.ext_event_map m left join public.events e on e.id::text = any (m.event_ids::text[])
    group by 1, 2
  on conflict do nothing;

-- 새로 들어온 일정을 사람별로 묶어 앱 알림을 넣고, 푸시로 보낼 목록을 돌려준다
create or replace function app_private.ext_news_claim() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r record; v_items jsonb := '[]'::jsonb; v_title text; v_body text; v_cal text;
  v_today text := (now() at time zone 'Asia/Seoul')::date::text;
begin
  -- 묶음 = 연동한 사람 + 계정(휴대폰이면 그 휴대폰의 같은 종류). 아직 들어오는 중이면 다음 차례로 미룬다
  create temp table if not exists _ext_new (
    link_id uuid, ext_event_id text, grp text, owner uuid, room_id uuid, kind text, first_time boolean,
    d text, t text, title text, sig text, quiet boolean) on commit drop;
  delete from _ext_new where true;
  insert into _ext_new
    with p as (
      select s.link_id, s.ext_event_id, s.first_seen, l.user_id, l.room_id, l.source_kind, l.created_at, l.window_to, l.sync_lease_until,
             l.user_id::text || '|' || coalesce(l.account_id::text, l.device_id || '|' || coalesce(l.source_kind, '')) as grp
        from app_private.ext_seen s join public.ext_cal_links l on l.id = s.link_id
        where s.notified_at is null
    ), ready as (
      select grp from p group by grp
        having max(first_seen) < now() - interval '60 seconds' and coalesce(max(sync_lease_until), '-infinity') < now()
    )
    select p.link_id, p.ext_event_id, p.grp, p.user_id, p.room_id, p.source_kind, p.first_seen < p.created_at + interval '10 minutes',
           x.d, x.t, x.title, x.d || '|' || coalesce(x.t, '') || '|' || coalesce(x.title, ''),
           x.d is null or (p.first_seen >= p.created_at + interval '10 minutes' and x.d >= (p.window_to - 1)::text)
             or exists (select 1 from app_private.ext_seen o where o.link_id = p.link_id and o.notified_at is not null
                          and o.sig = x.d || '|' || coalesce(x.t, '') || '|' || coalesce(x.title, ''))
      from p join ready using (grp)
      left join lateral (
        select e.date::text as d, e.time as t, e.title from public.ext_event_map m
          join public.events e on e.id::text = any (m.event_ids::text[])
          where m.link_id = p.link_id and m.ext_event_id = p.ext_event_id
            and e.ext_link_id = p.link_id and e.user_id = p.user_id and e.room_id = p.room_id
          order by e.date, e.time nulls first limit 1
      ) x on true;

  update app_private.ext_seen s set notified_at = now(), sig = n.sig
    from _ext_new n where n.link_id = s.link_id and n.ext_event_id = s.ext_event_id;

  for r in
    with who as (
      select n.*, m.user_id as uid from _ext_new n
        join public.members m on m.room_id = n.room_id and m.user_id is not null and not coalesce(m.is_virtual, false)
          and m.notifications_enabled is not false
        where not n.quiet and not (n.first_time and m.user_id = n.owner)
          and exists (select 1 from public.members o where o.room_id = n.room_id and o.user_id = n.owner and not coalesce(o.is_virtual, false))
    )
    select w.uid, w.owner, w.grp, max(w.kind) as kind, bool_and(w.first_time) as first_time,
           count(distinct w.ext_event_id) as n,
           (array_agg(jsonb_build_object('d', w.d, 't', w.t, 'title', w.title, 'room', w.room_id)
              order by (w.d < v_today), case when w.d >= v_today then w.d end, w.d desc, w.t nulls first))[1] as one,
           (select nullif(btrim(p.name), '') from public.profiles p where p.id = w.owner) as owner_name,
           coalesce((select (p.notif_prefs ->> 'event') = 'false' from public.profiles p where p.id = w.uid), false) as push_off
      from who w group by w.uid, w.owner, w.grp
  loop
    v_cal := case r.kind when 'naver' then '네이버' when 'icloud' then 'iCloud' when 'google' then '구글' else '휴대폰' end || ' 캘린더';
    if r.first_time then
      v_title := coalesce(r.owner_name, '멤버') || '님이 ' || v_cal || '를 연동했어요';
      v_body := '일정 ' || r.n || '개가 들어왔어요';
    else
      v_title := case when r.uid = r.owner then '' else coalesce(r.owner_name, '멤버') || '님의 ' end || case when v_cal = '휴대폰 캘린더' then v_cal else replace(v_cal, ' 캘린더', '') end || ' 일정이 들어왔어요';
      v_body := coalesce('''' || nullif(left(r.one ->> 'title', 60), '') || ''' · ', '')
        || extract(month from (r.one ->> 'd')::date) || '월 ' || extract(day from (r.one ->> 'd')::date) || '일'
        || coalesce(' ' || nullif(r.one ->> 't', ''), '')
        || case when r.n > 1 then ' 외 ' || (r.n - 1) || '개' else '' end;
    end if;
    insert into public.notifications (user_id, title, body, type, room_id, event_date, actor_user_id, read)
      values (r.uid, v_title, v_body, 'event_created', (r.one ->> 'room')::uuid, r.one ->> 'd', r.owner, false);
    if not r.push_off then
      v_items := v_items || jsonb_build_object('user_id', r.uid, 'title', v_title, 'body', v_body,
        'url', '/?room=' || (r.one ->> 'room') || '&date=' || (r.one ->> 'd'),
        'tag', 'ext-new-' || left(md5(r.grp || now()::text), 12));
    end if;
  end loop;
  return v_items;
end $$;

create or replace function app_private.ext_news_run() returns integer
language plpgsql security definer set search_path = '' as $$
declare v_items jsonb;
begin
  if not exists (select 1 from app_private.ext_seen where notified_at is null) then return 0; end if;
  v_items := app_private.ext_news_claim();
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

revoke all on function app_private.ext_seen_add(), app_private.ext_news_claim(), app_private.ext_news_run() from public, anon, authenticated;

select cron.schedule('ext-news', '*/2 * * * *', 'select app_private.ext_news_run()');
