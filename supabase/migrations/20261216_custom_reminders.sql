-- 맞춤 알림(2026-12-16) — 일정·할 일마다 '시작 N분 전' 알림 시간을 정한다(프리미엄, ECHO '5분 전에 알려줘' 포함).
--   events.reminders / todos.reminders = 시작 몇 분 전에 알릴지(0 = 시작할 때, 최대 7일 = 10080분, 5개까지).
--   일정: null = 예전처럼 1시간 전 한 번 · {} = 알림 없음 · {5,120} = 그 시간에만(1시간 전 기본 알림은 안 감).
--   할 일: null 또는 {} = 알림 없음(예전 그대로) · {..} = 그 시간에.
--   일정 내용과 같이 움직인다(함께 일정이면 참여자 모두에게, 여러 방 복사본은 한 사람에게 한 번).
-- 보낸 기록 public.reminder_log — push-cron(service_role)만 읽고 쓴다(앱은 못 봄). 10일 지나면 지움.

alter table public.events add column if not exists reminders smallint[];
alter table public.todos  add column if not exists reminders smallint[];

alter table public.events drop constraint if exists events_reminders_chk;
alter table public.events add constraint events_reminders_chk check (
  reminders is null or (cardinality(reminders) <= 5 and 0 <= all(reminders) and 10080 >= all(reminders)));
alter table public.todos drop constraint if exists todos_reminders_chk;
alter table public.todos add constraint todos_reminders_chk check (
  reminders is null or (cardinality(reminders) <= 5 and 0 <= all(reminders) and 10080 >= all(reminders)));

-- 맞춤 알림이 있는 줄만 빨리 찾게
create index if not exists events_reminders_idx on public.events (date) where reminders is not null and cardinality(reminders) > 0;
create index if not exists todos_reminders_idx  on public.todos (start_date) where reminders is not null and cardinality(reminders) > 0;

create table if not exists public.reminder_log (
  kind    text not null check (kind in ('e','t')),
  item_id uuid not null,
  occ     date not null,
  minutes smallint not null,
  user_id uuid not null,
  sent_at timestamptz not null default now(),
  primary key (kind, item_id, occ, minutes, user_id)
);
alter table public.reminder_log enable row level security;
revoke all on public.reminder_log from public, anon, authenticated;
create index if not exists reminder_log_sent_idx on public.reminder_log (sent_at);

-- 알림 확인을 5분 → 1분마다('5분 전' 알림이 늦지 않게)
select cron.alter_job(jobid, schedule := '* * * * *') from cron.job where jobname = 'reminder-notify';

-- 보낸 기록 청소(매일 04:50 KST)
select cron.unschedule(jobid) from cron.job where jobname = 'reminder-log-clean';
select cron.schedule('reminder-log-clean', '50 19 * * *',
  $$delete from public.reminder_log where sent_at < now() - interval '10 days'$$);
