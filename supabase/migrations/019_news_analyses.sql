-- Requires 018_news_ingestion.sql. Keep each classifier version's result immutable.
create table if not exists news.analyses (
  url text not null references news.articles(url),
  model text not null check (btrim(model) <> ''),
  prompt_version text not null check (btrim(prompt_version) <> ''),
  category text not null check (btrim(category) <> ''),
  relevance integer not null check (relevance between 0 and 100),
  importance integer not null check (importance between 0 and 100),
  recommended boolean not null,
  reason text not null check (length(btrim(reason)) between 1 and 400),
  tags jsonb not null check (
    jsonb_typeof(tags) = 'array' and jsonb_array_length(tags) between 1 and 5
    and not jsonb_path_exists(tags, '$[*] ? (@.type() != "string" || @ like_regex "^\\s*$")')
  ),
  input_tokens integer not null check (input_tokens >= 0),
  output_tokens integer not null check (output_tokens >= 0),
  created_at timestamptz not null,
  imported_at timestamptz not null default now(),
  primary key (url, model, prompt_version)
);

alter table news.analyses enable row level security;
revoke all on news.analyses from public, anon, authenticated, morse_news_ingest;
grant insert (url, model, prompt_version, category, relevance, importance, recommended,
              reason, tags, input_tokens, output_tokens, created_at)
  on news.analyses to morse_news_ingest;
drop policy if exists news_analysis_ingest on news.analyses;
create policy news_analysis_ingest on news.analyses for insert to morse_news_ingest
  with check (true);
