-- 일정 '봤어요' 기록(2026-12-17) — 인스타 스토리처럼: 멤버가 새 일정을 올리면 다른 멤버 프로필에 테두리,
-- 그 일정을 보면 테두리가 없어지고, 만든 사람은 누가 봤는지 볼 수 있다.
-- event_key = 함께 일정이면 shared_id(참여자마다 줄이 따로라서), 아니면 일정 id. 일정 내용은 담지 않는다.
create table if not exists public.event_seen (
  event_key text not null check (char_length(event_key) between 1 and 64),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (event_key, user_id)
);
create index if not exists event_seen_room_idx on public.event_seen (room_id, user_id);
create index if not exists event_seen_seen_at_idx on public.event_seen (seen_at);
alter table public.event_seen enable row level security;

-- 같은 방 멤버만 읽는다
drop policy if exists event_seen_select_room on public.event_seen;
create policy event_seen_select_room on public.event_seen for select to authenticated
  using (exists (select 1 from public.members m where m.room_id = event_seen.room_id and m.user_id = auth.uid()));
-- 내 줄만, 내가 멤버인 방에만 넣는다(고치기·지우기 없음)
drop policy if exists event_seen_insert_self on public.event_seen;
create policy event_seen_insert_self on public.event_seen for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.members m where m.room_id = event_seen.room_id and m.user_id = auth.uid()));

revoke all on public.event_seen from anon;
grant select, insert on public.event_seen to authenticated;

-- 30일 지난 기록은 지운다(테두리는 최근 3일 일정만 보므로 충분)
do $$ begin
  perform cron.unschedule('event-seen-clean');
exception when others then null; end $$;
select cron.schedule('event-seen-clean', '50 19 * * *', $$delete from public.event_seen where seen_at < now() - interval '30 days'$$);
