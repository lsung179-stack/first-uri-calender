-- 2026-12-18: 여운이 위젯(바로 말하기, meta.from='yeoun') 열기 수 'from_yeoun' 추가 — 나머지는 20261216_admin_echo_stats.sql 그대로
-- ECHO 사용 현황(관리자 페이지 'ECHO 학습' › 사용 현황, 2026-12-16)
-- 출처: audit_log 'echo.open'(meta.from = settings|top|widget(2.0 홈 화면 위젯 ECHO 마크, 2026-12-16), app = pwa|2.0, prem) · 'echo.done'(meta.kind) ·
--       'funnel.premium_view'(meta.from='echo' = ECHO 소개에서 구독 화면) · echo_log(대화 한 줄 = ok|miss|cancel, 끈 사람은 안 남음).
-- 사람별 내용·문장은 돌려주지 않는다(숫자만). 관리자 id 만.
create or replace function public.admin_echo_stats(p_days int default 30, p_excl_admin boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin constant uuid := '3bc13a8b-618d-4d47-abea-1eec4d682ec0';
  v_days int := least(greatest(coalesce(p_days, 30), 1), 90);
  v_since timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' - make_interval(days => v_days - 1);
  r jsonb;
begin
  if auth.uid() is distinct from v_admin then raise exception 'forbidden'; end if;

  with
  a as (
    select actor_user_id uid, action_type t, meta m, created_at at time zone 'Asia/Seoul' kst
      from public.audit_log
     where action_type in ('echo.open', 'echo.done', 'funnel.premium_view')
       and created_at >= v_since
       and (not p_excl_admin or actor_user_id is distinct from v_admin)
  ),
  o as (select * from a where t = 'echo.open'),
  d as (select * from a where t = 'echo.done'),
  l as (
    select user_id uid, result, kind, created_at at time zone 'Asia/Seoul' kst
      from public.echo_log
     where created_at >= v_since
       and (not p_excl_admin or user_id is distinct from v_admin)
  ),
  days as (
    select (date_trunc('day', now() at time zone 'Asia/Seoul') - make_interval(days => g))::date dd
      from generate_series(0, v_days - 1) g
  ),
  per_user as (select uid, count(*) n, count(distinct kst::date) dn from o group by uid)
  select jsonb_build_object(
    'days', v_days,
    'opens', (select count(*) from o),
    'open_users', (select count(distinct uid) from o),
    'open_prem', (select count(*) from o where (m->>'prem')::boolean is true),
    'open_free', (select count(*) from o where (m->>'prem')::boolean is false),
    'free_users', (select count(distinct uid) from o where (m->>'prem')::boolean is false),
    'from_top', (select count(*) from o where m->>'from' = 'top'),
    'from_widget', (select count(*) from o where m->>'from' = 'widget'),
    'from_yeoun', (select count(*) from o where m->>'from' = 'yeoun'),
    'from_settings', (select count(*) from o where coalesce(m->>'from', 'settings') = 'settings'),
    'app_pwa', (select count(*) from o where coalesce(m->>'app', 'pwa') = 'pwa'),
    'app_20', (select count(*) from o where m->>'app' = '2.0'),
    'repeat_users', (select count(*) from per_user where dn >= 2),
    'users_1', (select count(*) from per_user where n = 1),
    'users_2_5', (select count(*) from per_user where n between 2 and 5),
    'users_6p', (select count(*) from per_user where n >= 6),
    'done', (select count(*) from d),
    'done_users', (select count(distinct uid) from d),
    'done_kinds', coalesce((select jsonb_object_agg(k, c) from (select coalesce(m->>'kind', '?') k, count(*) c from d group by 1) x), '{}'::jsonb),
    'prem_view_from_echo', (select count(*) from a where t = 'funnel.premium_view' and m->>'from' = 'echo'),
    'msgs', (select count(*) from l),
    'msg_users', (select count(distinct uid) from l),
    'msg_ok', (select count(*) from l where result = 'ok'),
    'msg_miss', (select count(*) from l where result = 'miss'),
    'msg_cancel', (select count(*) from l where result = 'cancel'),
    'msg_kinds', coalesce((select jsonb_object_agg(k, c) from (select coalesce(kind, '?') k, count(*) c from l group by 1) x), '{}'::jsonb),
    'all_time_users', (select count(distinct actor_user_id) from public.audit_log
                        where action_type in ('echo.open', 'echo.open_top')
                          and (not p_excl_admin or actor_user_id is distinct from v_admin)),
    'daily', (
      select jsonb_agg(jsonb_build_object(
               'd', to_char(dd, 'MM-DD'),
               'opens', (select count(*) from o where o.kst::date = dd),
               'users', (select count(distinct uid) from o where o.kst::date = dd),
               'msgs', (select count(*) from l where l.kst::date = dd),
               'miss', (select count(*) from l where l.kst::date = dd and l.result = 'miss'),
               'done', (select count(*) from d where d.kst::date = dd)
             ) order by dd)
        from days
    )
  ) into r;
  return r;
end;
$$;

revoke execute on function public.admin_echo_stats(int, boolean) from public, anon;
grant execute on function public.admin_echo_stats(int, boolean) to authenticated;
