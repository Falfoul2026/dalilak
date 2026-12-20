-- Contact messages and test reminder requests (0014).
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(stmt text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'TEST FAILED (should have failed): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text) to anon, authenticated, service_role;

-- visitors send forms
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select submit_contact('add-shop', '{"shopName":"Bakkerij","city":"Gent","name":"Ali","email":"ali@x.be","lang":"nl","bot-field":"","n":5}');
select submit_contact('report', '{"shopName":"X","message":"phone wrong","name":"Sara","phone":"0470"}');
select t_err($$ select submit_contact('add-shop', '{"shopName":"No contact","name":"Z"}') $$, 'email or phone needed');
select t_err($$ select submit_contact('hack', '{"email":"a@b.c"}') $$, 'unknown form');
select t_err($$ select submit_contact('report', '[1,2]') $$, 'object only');
select t_err($$ select * from contact_messages $$, 'anon cannot read messages');
select t_err($$ insert into contact_messages (kind, data) values ('report', '{}') $$, 'anon cannot insert directly');
select t_err($$ select claim_contact_messages() $$, 'anon cannot claim');
select t_err($$ select admin_request_test_reminder(1) $$, 'anon cannot request test');
reset role;
select t_ok((select data ->> 'n' = '5' and not data ? 'bot-field' from contact_messages where kind = 'add-shop'), 'values cleaned');
select t_ok((select length(data ->> 'message') from contact_messages where kind = 'report') = 11, 'kept message');

-- long values are cut, flood guard
set role anon;
select submit_contact('advertise', json_build_object('email', 'a@b.c', 'message', repeat('x', 3000))::jsonb);
reset role;
select t_ok((select length(data ->> 'message') from contact_messages where kind = 'advertise') = 2000, 'long value cut to 2000');
insert into contact_messages (kind, data) select 'report', '{"email":"f@f.f"}' from generate_series(1, 40);
set role anon;
select t_err($$ select submit_contact('report', '{"email":"a@b.c"}') $$, 'flood guard');
reset role;
delete from contact_messages where data ->> 'email' = 'f@f.f';

-- a normal user sees nothing
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_ok((select count(*) from contact_messages) = 0, 'user sees no messages');
select t_err($$ select admin_set_message_handled(1, true) $$, 'user cannot mark');
select t_err($$ select admin_request_test_reminder(1) $$, 'user cannot request test');
reset role;

-- the admin reads and marks
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t_ok((select count(*) from contact_messages) = 3, 'admin sees messages');
select admin_set_message_handled(id, true) from contact_messages where kind = 'report';
select t_ok((select handled from contact_messages where kind = 'report'), 'marked handled');
select admin_request_test_reminder(1);
select admin_request_test_reminder(1);
select t_err($$ select admin_request_test_reminder(999999) $$, 'unknown place');
reset role;
select t_ok((select count(*) from test_reminder_requests where done_at is null) = 1, 'one pending test per place');

-- the scheduled job (service_role) claims each message and request once
set role service_role;
select t_ok((select count(*) from claim_contact_messages()) = 3, 'claims new messages');
select t_ok((select count(*) from claim_contact_messages()) = 0, 'never twice');
reset role;  -- (only to find the id: service_role has no table grants, like on Supabase)
select unclaim_contact_message(id) from contact_messages where kind = 'advertise';
set role service_role;
select t_ok((select count(*) from claim_contact_messages()) = 1, 'unclaimed comes back');
select t_ok((select count(*) from claim_test_reminder_requests()) = 1, 'claims test request');
select t_ok((select count(*) from claim_test_reminder_requests()) = 0, 'test request once');
reset role;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 12_github_pages'
