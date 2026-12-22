-- «ملاحظاتك» (0028): feedback without a contact, admin-only reading, separate flood guard.
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(stmt text, code text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then
    if sqlerrm like '%' || code || '%' then return; end if;
    raise exception 'TEST FAILED (wrong error %): %', sqlerrm, msg;
  end;
  raise exception 'TEST FAILED (should have failed): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text, text) to anon, authenticated;
delete from contact_messages;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select submit_contact('feedback', '{"topic":"problem","message":"الزر ما بيشتغل","from":"/offers","via":"app"}');
select t_err($$ select submit_contact('feedback', '{"topic":"idea"}') $$, 'message_needed', 'feedback needs words');
select t_err($$ select submit_contact('feedback', '{"message":"   "}') $$, 'message_needed', 'blank message');
select t_err($$ select submit_contact('report', '{"shopName":"X","message":"wrong"}') $$, 'contact_needed', 'other forms still need a contact');
select t_err($$ select submit_contact('hack', '{"email":"a@b.c"}') $$, 'kind_check', 'unknown form');
select t_err($$ select * from contact_messages $$, 'permission denied', 'anon cannot read feedback');
reset role;
select t_ok((select data ->> 'topic' = 'problem' and data ->> 'from' = '/offers' from contact_messages where kind = 'feedback'), 'feedback stored');

-- a burst of feedback stops feedback only
insert into contact_messages (kind, data) select 'feedback', '{"message":"flood"}' from generate_series(1, 40);
set role anon;
select t_err($$ select submit_contact('feedback', '{"message":"one more"}') $$, 'busy', 'feedback flood guard');
select submit_contact('report', '{"shopName":"X","message":"wrong","email":"a@b.c"}');
reset role;
delete from contact_messages;
insert into contact_messages (kind, data) select 'report', '{"email":"f@f.f"}' from generate_series(1, 40);
set role anon;
select t_err($$ select submit_contact('report', '{"email":"a@b.c"}') $$, 'busy', 'other forms flood guard');
select submit_contact('feedback', '{"message":"still works"}');
-- the sell form keeps its rules
reset role;
delete from contact_messages;
set role anon;
select t_err($$ select submit_contact('sell', '{"email":"a@b.c","price":"900"}') $$, 'terms_needed', 'sell needs terms');
select submit_contact('sell', '{"email":"a@b.c","price":"900","terms":"yes"}');
reset role;
select t_ok((select data ->> 'fee_eur' = '10' and data ? 'terms_version' from contact_messages where kind = 'sell'), 'sell fee kept');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_ok((select count(*) from contact_messages) = 0, 'a normal user sees nothing');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t_ok((select count(*) from contact_messages) = 1, 'the admin reads');
reset role;
delete from contact_messages;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text, text);
\o
\echo '  ok: 22_feedback'
