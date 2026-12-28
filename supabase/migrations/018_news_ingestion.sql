-- Provision the login password separately. No application credentials in migrations.
do $$
begin
  if not exists (select from pg_roles where rolname = 'morse_news_ingest') then
    create role morse_news_ingest nologin noinherit;
  end if;
end
$$;

create schema if not exists news;
revoke all on schema news from public, anon, authenticated;

create table if not exists news.articles (
  url text primary key check (url ~ '^https?://[^[:space:]]+$'),
  source text not null check (source ~ '^[a-z0-9_-]{1,64}$'),
  title text not null check (length(btrim(title)) > 0),
  published_at timestamptz,
  collected_at timestamptz not null,
  imported_at timestamptz not null default now()
);

alter table news.articles enable row level security;
revoke all on news.articles from public, anon, authenticated, morse_news_ingest;
grant usage on schema news to morse_news_ingest;
grant insert (url, source, title, published_at, collected_at)
  on news.articles to morse_news_ingest;
drop policy if exists news_ingest on news.articles;
create policy news_ingest on news.articles for insert to morse_news_ingest
  with check (true);
