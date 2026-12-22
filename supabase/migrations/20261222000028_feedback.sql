-- Dalilak – 0028: «ملاحظاتك» (send feedback). Anyone can say what is broken, missing or disliked, without leaving a name,
-- email or phone. Stored with the other forms (contact_messages, admin-only) and emailed to Yousef by the same job.
-- Does not depend on 0026 or 0027. Run once in the Supabase SQL editor (safe to run again).

alter table public.contact_messages drop constraint if exists contact_messages_kind_check;
alter table public.contact_messages add constraint contact_messages_kind_check
  check (kind in ('add-shop', 'report', 'advertise', 'sell', 'ad-interest', 'job-apply', 'feedback'));

-- Same as 0022, plus: feedback needs a message instead of an email/phone, and has its own flood guard, so a burst of
-- feedback never blocks the other forms (and the other way round).
create or replace function public.submit_contact(p_kind text, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  clean jsonb;
  price numeric;
  s public.market_settings;
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad_form'; end if;
  select coalesce(jsonb_object_agg(left(key, 40), left(trim(value #>> '{}'), 2000)), '{}'::jsonb)
    into clean
    from jsonb_each(p)
   where jsonb_typeof(value) in ('string', 'number', 'boolean') and trim(value #>> '{}') <> '' and key <> 'bot-field'
     and key not in ('terms_version', 'terms_accepted_at', 'fee_eur');
  if p_kind = 'feedback' then
    if char_length(coalesce(clean ->> 'message', '')) < 2 then raise exception 'message_needed'; end if;
  elsif coalesce(clean ->> 'email', '') = '' and coalesce(clean ->> 'phone', '') = '' then
    raise exception 'contact_needed';
  end if;
  if p_kind = 'sell' then
    if coalesce(clean ->> 'terms', '') <> 'yes' then raise exception 'terms_needed'; end if;
    begin
      price := replace(replace(clean ->> 'price', ' ', ''), ',', '.')::numeric;
    exception when others then price := null;
    end;
    if price is null or price < 0 or price > 100000000 then raise exception 'price_needed'; end if;
    select * into s from public.market_settings where id = 1;
    clean := clean || jsonb_build_object('price', trim_scale(price)::text, 'terms_version', s.terms_version,
      'terms_accepted_at', to_char(now() at time zone 'Europe/Brussels', 'YYYY-MM-DD HH24:MI:SS') || ' Brussels',
      'fee_eur', trim_scale(public.market_fee(price))::text,
      'featured_fee_eur', case when clean ->> 'boost' = 'yes' then trim_scale(s.featured_fee)::text end);
  end if;
  if (select count(*) from public.contact_messages
       where created_at > now() - interval '10 minutes' and (kind = 'feedback') = (p_kind = 'feedback')) >= 40 then
    raise exception 'busy';
  end if;
  insert into public.contact_messages (kind, data) values (p_kind, jsonb_strip_nulls(clean));
end $$;

revoke execute on function public.submit_contact(text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_contact(text, jsonb) to anon, authenticated;
