-- Restrict cold-start lookup to URLs already present in the worker's feeds.
create or replace function news.recommended_urls(candidates text[])
returns table(url text) language sql stable security definer set search_path=pg_catalog
as $$
  select latest.url from (
    select distinct on (a.url) a.url, a.recommended
    from news.analyses a where a.url = any(candidates)
    order by a.url, a.created_at desc, a.imported_at desc, a.model, a.prompt_version
  ) latest where latest.recommended;
$$;
revoke all on function news.recommended_urls(text[]) from public, anon, authenticated;
grant execute on function news.recommended_urls(text[]) to morse_news_ingest;
