-- 다른 멤버가 만든 일정을 지웠다가 '되돌리기'로 그대로 다시 넣으면 만든 사람(created_by)이 유지되게 한다.
-- 일정 내용은 보관하지 않는다 — 일정 id · 원래 만든 사람 · 지운 사람 · 내용 지문(md5)만 하루 동안.
-- 지운 본인이, 같은 id · 같은 내용으로 다시 넣을 때만 원래 만든 사람으로 돌아간다(다른 내용을 남의 이름으로 넣을 수 없다).

create table if not exists app_private.event_creator_keep (
  event_id   uuid primary key,
  created_by uuid,
  deleted_by uuid not null,
  sig        text not null,
  deleted_at timestamptz not null default now()
);
alter table app_private.event_creator_keep enable row level security;
revoke all on app_private.event_creator_keep from public, anon, authenticated;

-- 내용 지문 — 넣을 때 서버가 정하거나 바뀌는 칸(만든 사람·시각·알림 보낸 시각·순서)은 뺀다
create or replace function app_private.event_keep_sig(e public.events)
returns text language sql stable set search_path = '' as $$
  select md5((to_jsonb(e) - array['created_by','created_at','updated_at','reminder_sent_at','order_index'])::text)
$$;
revoke all on function app_private.event_keep_sig(public.events) from public, anon, authenticated;

create or replace function app_private.events_keep_creator()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- 내가 만든 일정이 아닐 때만 적는다(옛 일정 = created_by 없음 + 줄 주인이 남)
  if auth.uid() is not null
     and old.created_by is distinct from auth.uid()
     and (old.created_by is not null or old.user_id is distinct from auth.uid()) then
    insert into app_private.event_creator_keep(event_id, created_by, deleted_by, sig)
    values (old.id, old.created_by, auth.uid(), app_private.event_keep_sig(old))
    on conflict (event_id) do update
      set created_by = excluded.created_by, deleted_by = excluded.deleted_by, sig = excluded.sig, deleted_at = now();
  end if;
  return old;
end $$;
revoke all on function app_private.events_keep_creator() from public, anon, authenticated;

drop trigger if exists events_keep_creator on public.events;
create trigger events_keep_creator after delete on public.events
  for each row execute function app_private.events_keep_creator();

create or replace function public.events_set_created_by()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare
  k app_private.event_creator_keep;
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    if auth.uid() is not null and new.id is not null then
      delete from app_private.event_creator_keep
        where event_id = new.id and deleted_by = auth.uid()
        returning * into k;
      if found and k.deleted_at > now() - interval '1 day' and k.sig = app_private.event_keep_sig(new) then
        new.created_by := k.created_by;
      end if;
    end if;
  else
    new.created_by := old.created_by;
  end if;
  return new;
end $$;

-- 하루 지난 기록 지우기(매일 04:40 KST)
select cron.unschedule('event-creator-keep-clean') where exists (select 1 from cron.job where jobname = 'event-creator-keep-clean');
select cron.schedule('event-creator-keep-clean', '40 19 * * *',
  $$delete from app_private.event_creator_keep where deleted_at < now() - interval '1 day'$$);
