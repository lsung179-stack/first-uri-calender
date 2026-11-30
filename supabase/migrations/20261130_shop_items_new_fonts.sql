-- 2026-11-30 스토어 새 글꼴 2종(사용자 "스토어에 글꼴을 새로 두가지 정도 출시해줘") — 라이브 적용함
-- 베이글(Bagel Fat One) · 함렛(Hahmlet), 다른 글꼴과 같은 10코인
insert into public.shop_items(item_type, item_key, price, active)
values ('font','bagel',10,true), ('font','hahmlet',10,true)
on conflict do nothing;
