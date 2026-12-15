-- 2026-12-15 방 코드 바꾸기(사용자 지시 "설정 코드에서 복사버튼 옆에 코드변경 버튼")
-- 방장(또는 관리자)만. 새 코드는 서버가 만든다(앱과 같은 글자: 0·O·I·1 제외 32자, 6자리, 겹치지 않게).
-- 예전 코드로 받아 둔 입장 허가(아직 안 들어온 사람)도 지운다 → 예전 코드·예전 초대 링크로는 못 들어옴.
-- 이미 들어온 멤버는 그대로.
create or replace function public.reissue_room_code(p_room uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_code text;
  v_abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  select owner_id into v_owner from public.rooms where id = p_room;
  if v_owner is null then raise exception 'room not found'; end if;
  if auth.uid() is distinct from v_owner and auth.uid() is distinct from '3bc13a8b-618d-4d47-abea-1eec4d682ec0'::uuid then
    raise exception 'permission denied: only the room owner can change the code';
  end if;
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_abc, 1 + floor(random() * 32)::int, 1);
    end loop;
    exit when not exists (select 1 from public.rooms where code = v_code);
  end loop;
  update public.rooms set code = v_code where id = p_room;
  delete from app_private.room_join_grants g
   where g.room_id = p_room
     and not exists (select 1 from public.members m where m.room_id = p_room and m.user_id = g.user_id);
  return v_code;
end $$;
revoke execute on function public.reissue_room_code(uuid) from public, anon;
grant execute on function public.reissue_room_code(uuid) to authenticated;
-- 되돌리기: drop function public.reissue_room_code(uuid);
