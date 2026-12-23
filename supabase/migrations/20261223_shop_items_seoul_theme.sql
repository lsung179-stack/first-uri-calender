-- 한강 노을 테마(seoul) 코인 판매 — 다른 테마와 같은 30코인 (2026-12-23 라이브 적용)
insert into public.shop_items(item_type,item_key,price,active) values ('skin','seoul',30,true)
on conflict (item_type,item_key) do nothing;
