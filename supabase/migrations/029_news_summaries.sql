-- Private drafts. One row per generation, including bilingual responses.
create table if not exists news.summaries (
  url text not null references news.articles(url),
  model text not null check (btrim(model) <> ''),
  prompt_version text not null check (btrim(prompt_version) <> ''),
  summary_ko text check (length(btrim(summary_ko)) between 1 and 600),
  summary_en text check (length(btrim(summary_en)) between 1 and 600),
  body_source text not null check (body_source in ('rss', 'local')),
  body_chars integer not null check (body_chars > 0),
  input_tokens integer not null check (input_tokens >= 0),
  output_tokens integer not null check (output_tokens >= 0),
  created_at timestamptz not null,
  imported_at timestamptz not null default now(),
  check (summary_ko is not null or summary_en is not null),
  primary key (url, model, prompt_version)
);

alter table news.summaries enable row level security;
revoke all on news.summaries from public, anon, authenticated, morse_news_ingest;
grant insert (url, model, prompt_version, summary_ko, summary_en, body_source,
              body_chars, input_tokens, output_tokens, created_at)
  on news.summaries to morse_news_ingest;
drop policy if exists news_summary_ingest on news.summaries;
create policy news_summary_ingest on news.summaries for insert to morse_news_ingest
  with check (true);
