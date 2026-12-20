-- Offers & discounts (0013).
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(stmt text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'TEST FAILED (should have failed): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text) to anon, authenticated;

-- a hidden shop for the "shop must be active" rule
update listings set status = 'hidden' where id = (select max(id) from listings);
update listings set status = 'active' where id = 1;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_err($$ select admin_save_offer(null, '{"listing_id":1,"title":"Hack","discount_percent":50,"starts_on":"2026-01-01","ends_on":"2030-01-01"}') $$, 'anon cannot create offer');
select t_err($$ insert into offers (listing_id, title, discount_percent, starts_on, ends_on) values (1, 'Hack', 50, '2026-01-01', '2030-01-01') $$, 'anon cannot insert');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_err($$ select admin_save_offer(null, '{"listing_id":1,"title":"Hack","discount_percent":50,"starts_on":"2026-01-01","ends_on":"2030-01-01"}') $$, 'user cannot create offer');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
-- running now: the sample offer of M et Mme Falfoul
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'خصم 20% لزباين دليلك', 'discount_percent', 20,
  'description', 'على كل الطلبات', 'starts_on', (today_brussels() - 1)::text, 'ends_on', (today_brussels() + 10)::text)::jsonb);
-- ends today (still shown), starts today (shown)
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'Ends today', 'discount_percent', 10,
  'starts_on', (today_brussels() - 5)::text, 'ends_on', today_brussels()::text)::jsonb);
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'Starts today', 'discount_percent', 15,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() + 3)::text)::jsonb);
-- expired, not started, switched off, hidden shop
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'Expired', 'discount_percent', 10,
  'starts_on', (today_brussels() - 9)::text, 'ends_on', (today_brussels() - 1)::text)::jsonb);
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'Tomorrow', 'discount_percent', 10,
  'starts_on', (today_brussels() + 1)::text, 'ends_on', (today_brussels() + 9)::text)::jsonb);
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'Switched off', 'discount_percent', 10, 'is_active', false,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() + 9)::text)::jsonb);
select admin_save_offer(null, json_build_object('listing_id', (select max(id) from listings), 'title', 'Hidden shop', 'discount_percent', 10,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() + 9)::text)::jsonb);
-- validation
select t_err($$ select admin_save_offer(null, '{"listing_id":1,"title":"Bad dates","discount_percent":10,"starts_on":"2026-12-10","ends_on":"2026-12-01"}') $$, 'end before start');
select t_err($$ select admin_save_offer(null, '{"listing_id":1,"title":"Too much","discount_percent":101,"starts_on":"2026-12-01","ends_on":"2026-12-10"}') $$, 'max 100%');
select t_err($$ select admin_save_offer(null, '{"listing_id":1,"title":"Zero","discount_percent":0,"starts_on":"2026-12-01","ends_on":"2026-12-10"}') $$, 'min 1%');
select t_err($$ select admin_save_offer(null, '{"listing_id":1,"title":"No end","discount_percent":10,"starts_on":"2026-12-01"}') $$, 'end date required');
select t_err($$ select admin_save_offer(null, '{"listing_id":999999,"title":"No shop","discount_percent":10,"starts_on":"2026-12-01","ends_on":"2026-12-10"}') $$, 'shop must exist');
select t_err($$ select admin_save_offer(424242, '{"listing_id":1,"title":"Missing","discount_percent":10,"starts_on":"2026-12-01","ends_on":"2026-12-10"}') $$, 'update unknown offer');
select t_ok((select count(*) from offers) = 7, 'admin sees all');
-- edit: switch the expired one back on with new dates, keep is_active when not sent
select admin_save_offer(id, json_build_object('listing_id', 1, 'title', 'Expired again', 'discount_percent', 30, 'description', '',
  'starts_on', (today_brussels() - 30)::text, 'ends_on', (today_brussels() - 20)::text)::jsonb) from offers where title = 'Expired';
select t_ok((select discount_percent = 30 and description is null and is_active from offers where title = 'Expired again'), 'edited, empty conditions cleared');
-- delete
select admin_save_offer(null, json_build_object('listing_id', 1, 'title', 'To delete', 'discount_percent', 5,
  'starts_on', today_brussels()::text, 'ends_on', today_brussels()::text)::jsonb);
select admin_delete_offer(id) from offers where title = 'To delete';
select t_ok(not exists (select 1 from offers where title = 'To delete'), 'deleted');
-- 0017: Ramadan offers (default off, kept when not sent, switched by the admin)
select t_ok((select not is_ramadan from offers where title = 'Starts today'), 'not Ramadan by default');
select admin_save_offer(id, json_build_object('listing_id', 1, 'title', 'Starts today', 'discount_percent', 15, 'is_ramadan', true,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() + 3)::text)::jsonb) from offers where title = 'Starts today';
select admin_save_offer(id, json_build_object('listing_id', 1, 'title', 'Starts today', 'discount_percent', 15,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() + 3)::text)::jsonb) from offers where title = 'Starts today';
select t_ok((select is_ramadan from offers where title = 'Starts today'), 'Ramadan flag kept when not sent');
select t_err($$ select admin_delete_offer(424242) $$, 'delete unknown offer');
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select string_agg(title, ',' order by title) from offers) = 'Ends today,Starts today,خصم 20% لزباين دليلك', 'public sees only running offers of active shops');
select t_err($$ select admin_delete_offer(id) from offers limit 1 $$, 'anon cannot delete');
select t_err($$ update offers set discount_percent = 99 $$, 'anon cannot update');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_ok((select count(*) from offers) = 3, 'user sees running offers only');
select t_err($$ delete from offers $$, 'user cannot delete directly');
reset role;

-- a shop removed from the directory takes its offers with it
delete from listings where id = (select max(id) from listings);
select t_ok(not exists (select 1 from offers where title = 'Hidden shop'), 'offers of a deleted shop are removed');

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 11_offers'
