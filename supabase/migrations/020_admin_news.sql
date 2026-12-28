-- Requires 018 and 019. Use the latest result per article for editorial metrics,
-- but count every successful model/version when calculating usage.
create or replace function public.morse_admin_news(start_at integer, selection text)
returns jsonb language sql stable security definer set search_path = pg_catalog
as $$
  with latest as (
    select distinct on (url) *
    from news.analyses
    order by url, created_at desc, imported_at desc, model, prompt_version
  ), items as (
    select a.url, a.source, a.title, a.published_at, b.model, b.prompt_version,
      b.category, b.relevance, b.importance, b.recommended, b.reason, b.tags,
      b.input_tokens, b.output_tokens
    from news.articles a left join latest b using (url)
    where selection = 'all' or (selection = 'recommended' and b.recommended)
      or (selection = 'pending' and b.url is null)
  )
  select jsonb_build_object(
    'articles', (select count(*) from news.articles),
    'analyzed', (select count(*) from latest),
    'recommended', (select count(*) from latest where recommended),
    'categories', (select jsonb_object_agg(category, n) from
      (select category, count(*) n from latest group by category) c),
    'sources', (select jsonb_object_agg(source, n) from
      (select source, count(*) n from news.articles group by source) s),
    'usage', (select coalesce(jsonb_agg(u), '[]') from (
      select model, sum(input_tokens) as inputs, sum(output_tokens) as outputs
      from news.analyses group by model order by model
    ) u),
    'total', (select count(*) from items),
    'items', (select coalesce(jsonb_agg(i), '[]') from (
      select * from items order by importance desc nulls last, relevance desc nulls last,
        published_at desc nulls last, url limit 10 offset greatest(start_at, 0)
    ) i)
  );
$$;

revoke all on function public.morse_admin_news(integer,text) from public, anon, authenticated;
grant execute on function public.morse_admin_news(integer,text) to service_role;
