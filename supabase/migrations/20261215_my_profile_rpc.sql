-- 개인정보 1단계(AP-0004): 내 프로필 한 줄만 돌려주는 함수.
-- 다음 단계에서 profiles 의 email·agreed_at·notif_prefs·provider 읽기 권한을 거둬도
-- 앱이 자기 정보는 이 함수로 계속 읽을 수 있게 미리 만들어 둔다. (지금은 권한 변경 없음)
create or replace function public.my_profile()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select to_jsonb(p) from public.profiles p where p.id = auth.uid();
$$;

revoke execute on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;
