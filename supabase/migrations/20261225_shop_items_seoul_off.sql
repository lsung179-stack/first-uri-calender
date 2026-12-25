-- 한강 노을 테마(seoul) 삭제 — 코인 판매 끄기 (2026-12-25 라이브 적용, 구매 0건)
update public.shop_items set active=false where item_type='skin' and item_key='seoul';
