-- 사진 비공개 준비(AP-0005): 버킷은 아직 공개 그대로. 앱이 '기한 있는 주소'(signed URL)로 사진을 보이게 바꾸기 전에,
-- 그 주소를 만들 수 있는 사람(storage SELECT)을 넓힌다.
-- 기존 event_photos_select: 사진 폴더(첫 칸 = 방 id)의 방 멤버 / 내 테마 폴더 / 관리자.
-- 문제: 다른 방에 복사한 일정은 사진 주소가 원래 방 폴더 그대로라(2026-12-15 기준 65장 중 14장) 복사된 방 멤버는 못 연다.
-- → 내 방 일정 중 그 사진을 쓰는 일정이 있으면 읽기 허용.
create or replace function app_private.can_read_event_photo(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.events e
    where e.room_id in (select public.get_my_room_ids())
      and (
        e.photo_url = 'https://bgqzkkaslqchbovzrkao.supabase.co/storage/v1/object/public/event-photos/' || p_name
        or e.photo_urls @> jsonb_build_array('https://bgqzkkaslqchbovzrkao.supabase.co/storage/v1/object/public/event-photos/' || p_name)
      )
  );
$$;
revoke execute on function app_private.can_read_event_photo(text) from public, anon;
grant execute on function app_private.can_read_event_photo(text) to authenticated;

drop policy if exists event_photos_select_via_event on storage.objects;
create policy event_photos_select_via_event on storage.objects
  for select to authenticated
  using (bucket_id = 'event-photos' and app_private.can_read_event_photo(name));
