-- Dalilak – 0012: pinned featured listing (decision by Yousef).
-- M et Mme Falfoul (id 1) is always the first featured place: first in «خياراتنا المفضلة»
-- (home strip and the picks page) and first among the featured results of a search, however many
-- shops subscribe. The other featured places keep rotating fairly after it.
-- "الأعلى تقييماً" (top_rated) is NOT changed: it ranks by real ratings only.
-- Run once in the Supabase SQL editor.

-- Generated from the id, so it can't be lost by an import or an edit.
alter table public.listings add column if not exists pinned boolean generated always as (id = 1) stored;

-- Same as 0003, with pinned premium places before the other premium places.
create or replace function public.search_listings(
  q          text    default null,
  p_category text    default null,
  p_province text    default null,
  p_boost    boolean default true,
  p_limit    int     default 50,
  p_offset   int     default 0
)
returns setof public.listings
language sql stable set search_path = '' as $$
  with params as (select nullif(public.normalize_text(trim(q)), '') as nq)
  select l.*
    from public.listings l
    join public.categories c on c.slug = l.category
    cross join params p
   where l.status = 'active'
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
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

-- Same as 0003: pinned first, then the fair shuffle.
create or replace function public.featured_listings(
  p_category text default null,
  p_province text default null,
  p_seed     text default null,
  p_limit    int  default 20
)
returns setof public.listings
language sql stable set search_path = '' as $$
  select l.*
    from public.listings l
   where l.status = 'active'
     and public.premium_active(l)
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
   order by l.pinned desc, md5(l.id::text || coalesce(p_seed, to_char(now(), 'YYYYMMDDHH24')))
   limit least(greatest(p_limit, 1), 100)
$$;
