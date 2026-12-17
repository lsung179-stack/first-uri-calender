-- 맞춤 알림 보낸 기록에 '그때 시작 시각(분)'도 넣는다(2026-12-17).
-- 예전엔 (일정, 날짜, 몇 분 전, 사람) 만 봐서, 같은 날 안에서 시작 시간을 바꾸면(수정 창·시간표 끌기)
-- 새 시각의 알림이 '이미 보냄'으로 걸러져 안 갔다. 예전 줄은 at_min = -1(어느 시각이든 보낸 것으로 본다 — push-cron).
alter table public.reminder_log add column if not exists at_min smallint not null default -1;
alter table public.reminder_log drop constraint if exists reminder_log_pkey;
alter table public.reminder_log add primary key (kind, item_id, occ, minutes, user_id, at_min);

-- ECHO 학습 정규화 함수 — 검색 경로 고정(보안 점검 경고)
alter function app_private.echo_norm(text) set search_path = pg_catalog, public;
