-- Dalilak – 0019: ready for Europe. Every region (province) belongs to a country; visitors pick the country
-- they live in and the lists only show places there. Only Belgium is active for now; another country is
-- opened by adding its regions and setting is_active (no code change in the database functions).
-- Run once in the Supabase SQL editor (safe to run again).

create table if not exists public.countries (
  code       text primary key check (code ~ '^[A-Z]{2}$'),
  name_ar    text not null,
  name_fr    text not null,
  name_nl    text not null,
  name_en    text not null,
  flag       text not null,
  is_active  boolean not null default false,
  sort_order int not null default 0
);
revoke all on public.countries from anon, authenticated;
grant select on public.countries to anon, authenticated;
alter table public.countries enable row level security;
drop policy if exists countries_select on public.countries;
create policy countries_select on public.countries for select using (true);

insert into public.countries (code, name_ar, name_fr, name_nl, name_en, flag, is_active, sort_order) values
  ('BE', 'بلجيكا',   'Belgique',   'België',     'Belgium',     '🇧🇪', true,  1),
  ('NL', 'هولندا',   'Pays-Bas',   'Nederland',  'Netherlands', '🇳🇱', false, 2),
  ('FR', 'فرنسا',    'France',     'Frankrijk',  'France',      '🇫🇷', false, 3),
  ('DE', 'ألمانيا',  'Allemagne',  'Duitsland',  'Germany',     '🇩🇪', false, 4),
  ('LU', 'لوكسمبورغ', 'Luxembourg', 'Luxemburg',  'Luxembourg',  '🇱🇺', false, 5)
on conflict (code) do nothing;

alter table public.provinces add column if not exists country text not null default 'BE'
  references public.countries on update cascade;

-- Same functions as before, with an optional country filter (p_country, null = all countries).
drop function if exists public.search_listings(text, text, text, boolean, int, int);
create or replace function public.search_listings(
  q          text    default null,
  p_category text    default null,
  p_province text    default null,
  p_boost    boolean default true,
  p_limit    int     default 50,
  p_offset   int     default 0,
  p_country  text    default null
)
returns setof public.listings
language sql stable set search_path = '' as $$
  with params as (select nullif(public.normalize_text(trim(q)), '') as nq)
  select l.*
    from public.listings l
    join public.categories c on c.slug = l.category
    join public.provinces pr on pr.slug = l.province
    cross join params p
   where l.status = 'active'
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
     and (p_country is null or pr.country = p_country)
     and (p.nq is null
          or l.search_doc like '%' || p.nq || '%'
          or extensions.word_similarity(p.nq, l.search_doc) > 0.45
          or public.normalize_text(c.name_ar || ' ' || c.name_fr || ' ' || c.name_nl || ' ' || c.name_en)
               like '%' || p.nq || '%')
   order by
     case when p_boost and public.premium_active(l) then (case when l.pinned then 0 else 1 end) else 2 end,
     case when p.nq is not null and l.search_doc like '%' || p.nq || '%' then 0 else 1 end,
     l.rating_google desc nulls last,
     l.reviews_google desc,
     l.id
   limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0)
$$;

drop function if exists public.top_rated(text, text, int);
create or replace function public.top_rated(
  p_category text default null,
  p_province text default null,
  p_limit    int  default 50,
  p_country  text default null
)
returns setof public.listings
language sql stable set search_path = '' as $$
  select l.*
    from public.listings l
    join public.provinces pr on pr.slug = l.province
   where l.status = 'active'
     and (l.reviews_google + l.app_reviews_count) > 0
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
     and (p_country is null or pr.country = p_country)
   order by public.rating_score(l) desc, (l.reviews_google + l.app_reviews_count) desc, l.id
   limit least(greatest(p_limit, 1), 100)
$$;

drop function if exists public.featured_listings(text, text, text, int);
create or replace function public.featured_listings(
  p_category text default null,
  p_province text default null,
  p_seed     text default null,
  p_limit    int  default 20,
  p_country  text default null
)
returns setof public.listings
language sql stable set search_path = '' as $$
  select l.*
    from public.listings l
    join public.provinces pr on pr.slug = l.province
   where l.status = 'active'
     and public.premium_active(l)
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
     and (p_country is null or pr.country = p_country)
   order by l.pinned desc, md5(l.id::text || coalesce(p_seed, to_char(now(), 'YYYYMMDDHH24')))
   limit least(greatest(p_limit, 1), 100)
$$;

revoke execute on function
  public.search_listings(text, text, text, boolean, int, int, text),
  public.top_rated(text, text, int, text),
  public.featured_listings(text, text, text, int, text)
from public, anon, authenticated;
grant execute on function
  public.search_listings(text, text, text, boolean, int, int, text),
  public.top_rated(text, text, int, text),
  public.featured_listings(text, text, text, int, text)
to anon, authenticated;
