-- Bruno (0024): channel links readable by all, changed only by the admin; Bruno's pick shown only within its dates.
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

update listings set status = 'active' where id = 1;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select count(*) = 1 and bool_and(facebook_url = 'https://www.facebook.com/brunoinbrusselsbe') from bruno_settings), 'settings readable, default links');
select t_err($$ update bruno_settings set youtube_url = 'https://evil.example' $$, 'anon cannot update settings');
select t_err($$ select t_ok((select bruno_pick_fee = 40 from market_settings), 'pick price 40');
select admin_save_market_settings('{"bruno_pick_fee":"45"}');
select t_ok((select bruno_pick_fee = 45 and high_fee = 100 from market_settings), 'admin changes pick price only');
select admin_save_market_settings('{"bruno_pick_fee":"40"}');
select admin_save_bruno_settings('{"youtube_url":"https://evil.example"}') $$, 'anon cannot save settings');
select t_err($$ select admin_save_bruno_pick(null, '{"listing_id":1,"starts_on":"2026-01-01","ends_on":"2030-01-01"}') $$, 'anon cannot pick');
select t_err($$ insert into bruno_picks (listing_id, starts_on, ends_on) values (1, '2026-01-01', '2030-01-01') $$, 'anon cannot insert pick');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_err($$ select admin_save_bruno_pick(null, '{"listing_id":1,"starts_on":"2026-01-01","ends_on":"2030-01-01"}') $$, 'user cannot pick');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_save_bruno_settings('{"youtube_url":"https://www.youtube.com/@bruno","tiktok_url":" ","live_url":"https://bruno-live-cam.netlify.app/"}');
select t_err($$ select admin_save_bruno_settings('{"youtube_url":"javascript:alert(1)"}') $$, 'links must be https');
select admin_save_bruno_pick(null, json_build_object('listing_id', 1, 'note', 'أطيب فلافل ببروكسل!', 'is_paid', true,
  'starts_on', (today_brussels() - 1)::text, 'ends_on', (today_brussels() + 6)::text)::jsonb);
select admin_save_bruno_pick(null, json_build_object('listing_id', 1, 'note', 'Next week',
  'starts_on', (today_brussels() + 7)::text, 'ends_on', (today_brussels() + 13)::text)::jsonb);
select t_err($$ select admin_save_bruno_pick(null, json_build_object('listing_id', 1, 'offer_id', 999999,
  'starts_on', today_brussels()::text, 'ends_on', today_brussels()::text)::jsonb) $$, 'offer must belong to the shop');
select t_err($$ select admin_save_bruno_pick(null, json_build_object('listing_id', 1,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() - 1)::text)::jsonb) $$, 'end after start');
select t_ok((select count(*) = 2 from bruno_picks), 'admin sees all picks');
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select youtube_url = 'https://www.youtube.com/@bruno' and tiktok_url is null from bruno_settings), 'links saved, blanks cleared');
select t_ok((select count(*) = 1 and bool_and(is_paid) from bruno_picks), 'only this week''s pick is public');
reset role;

update listings set status = 'hidden' where id = 1;
set role anon;
select t_ok((select count(*) = 0 from bruno_picks), 'hidden shop: no pick');
reset role;
update listings set status = 'active' where id = 1;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_delete_bruno_pick(id) from bruno_picks;
select t_ok((select count(*) = 0 from bruno_picks), 'admin deletes picks');
reset role;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 18_bruno'
