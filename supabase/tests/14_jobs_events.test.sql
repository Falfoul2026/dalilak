-- Jobs and events (0018): admin-only writes; public sees running jobs and events that are not over.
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

set role anon;
select t_err($$ select admin_save_post(null, '{"kind":"job","title":"Hack","city":"X","starts_on":"2026-01-01","ends_on":"2030-01-01"}') $$, 'anon cannot create');
select t_err($$ insert into posts (kind, title, city, starts_on, ends_on) values ('job', 'Hack', 'X', '2026-01-01', '2030-01-01') $$, 'anon cannot insert');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_err($$ select admin_save_post(null, '{"kind":"job","title":"Hack","city":"X","starts_on":"2026-01-01","ends_on":"2030-01-01"}') $$, 'user cannot create');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_save_post(null, json_build_object('kind', 'job', 'title', 'مطلوب شيف', 'city', 'Bruxelles', 'employer', 'M et Mme Falfoul',
  'listing_id', 1, 'starts_on', (today_brussels() - 1)::text, 'ends_on', (today_brussels() + 20)::text)::jsonb);
select admin_save_post(null, json_build_object('kind', 'job', 'title', 'Future job', 'city', 'Gent',
  'starts_on', (today_brussels() + 2)::text, 'ends_on', (today_brussels() + 20)::text)::jsonb);
select admin_save_post(null, json_build_object('kind', 'event', 'title', 'سوق رمضان', 'city', 'Antwerpen', 'place', 'Zaal X', 'time_text', '18:00', 'is_ramadan', true,
  'link_url', 'https://example.com', 'starts_on', (today_brussels() + 30)::text, 'ends_on', (today_brussels() + 31)::text)::jsonb);
select admin_save_post(null, json_build_object('kind', 'event', 'title', 'Past event', 'city', 'Liège',
  'starts_on', (today_brussels() - 3)::text, 'ends_on', (today_brussels() - 1)::text)::jsonb);
select admin_save_post(null, json_build_object('kind', 'event', 'title', 'Off event', 'city', 'Liège', 'is_active', false,
  'starts_on', today_brussels()::text, 'ends_on', today_brussels()::text)::jsonb);
select t_err($$ select admin_save_post(null, '{"kind":"ad","title":"Bad kind","city":"X","starts_on":"2026-01-01","ends_on":"2026-01-02"}') $$, 'kind checked');
select t_err($$ select admin_save_post(null, '{"kind":"event","title":"Bad link","city":"X","link_url":"javascript:alert(1)","starts_on":"2026-01-01","ends_on":"2026-01-02"}') $$, 'https links only');
select t_err($$ select admin_save_post(null, '{"kind":"event","title":"Bad dates","city":"X","starts_on":"2026-01-05","ends_on":"2026-01-02"}') $$, 'end after start');
select t_ok((select count(*) from posts) = 5, 'admin sees all');
select t_ok((select count(*) from posts where is_ramadan) = 1, 'Ramadan event flagged');
select admin_save_post(id, json_build_object('title', 'مطلوب شيف وطباخ', 'city', 'Bruxelles', 'employer', '',
  'starts_on', (today_brussels() - 1)::text, 'ends_on', (today_brussels() + 20)::text)::jsonb) from posts where title = 'مطلوب شيف';
select t_ok((select employer is null and listing_id is null and is_active from posts where title = 'مطلوب شيف وطباخ'), 'edited, empty fields cleared');
select admin_delete_post(id) from posts where title = 'Off event';
select t_err($$ select admin_delete_post(424242) $$, 'delete unknown');
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select string_agg(title, ',' order by title) from posts) = 'سوق رمضان,مطلوب شيف وطباخ', 'public: running job and upcoming event only');
select t_err($$ update posts set title = 'x' $$, 'anon cannot update');
reset role;

-- job applications are a contact form kind
set role anon;
select submit_contact('job-apply', '{"name":"Ali","phone":"0470000000","job":"#1 مطلوب شيف"}'::jsonb);
reset role;
select t_ok(exists (select 1 from contact_messages where kind = 'job-apply'), 'job application stored');

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 14_jobs_events'
