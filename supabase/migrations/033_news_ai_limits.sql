-- Reservations survive process crashes and count even when the provider times out.
create table if not exists news.ai_requests (
  id bigint generated always as identity primary key,
  url text not null references news.articles(url),
  mode text not null check (mode in ('headline','ko','en','both')),
  day_kst date not null,
  reserved_at timestamptz not null default clock_timestamp()
);
create index if not exists ai_requests_url on news.ai_requests(url);
create index if not exists ai_requests_day on news.ai_requests(day_kst);
alter table news.ai_requests enable row level security;
revoke all on news.ai_requests from public, anon, authenticated, morse_news_ingest;

-- Return only eligibility for known URLs. A bilingual request may need one language.
create or replace function news.ai_mode(article text, wanted text)
returns text language sql stable security definer set search_path=pg_catalog as $$
  with covered as (
    select mode from news.ai_requests where url=article
    union all select 'headline' from news.analyses where url=article
    union all select 'ko' from news.summaries where url=article and summary_ko is not null
    union all select 'en' from news.summaries where url=article and summary_en is not null
  ), missing as (
    select wanted in ('both','ko') and not exists(select from covered where mode in ('ko','both')) ko,
           wanted in ('both','en') and not exists(select from covered where mode in ('en','both')) en
  )
  select case
    when not exists(select from news.articles where url=article) then 'missing'
    when wanted='headline' and not exists(select from covered where mode='headline') then 'headline'
    when ko and en then 'both' when ko then 'ko' when en then 'en'
    else 'skip' end from missing;
$$;

create or replace function news.reserve_ai(article text, wanted text)
returns text language plpgsql security definer set search_path=pg_catalog as $$
declare
  today date;
  chosen text;
begin
  -- Serialize only the short reservation transaction, never the provider request.
  perform pg_advisory_xact_lock(330019, 1);
  today := (clock_timestamp() at time zone 'Asia/Seoul')::date;
  chosen := news.ai_mode(article,wanted);
  if chosen in ('skip','missing') then return chosen; end if;
  if (select count(*) from news.ai_requests where day_kst=today
      and (mode='headline')=(chosen='headline')) >=
      (case when chosen='headline' then 30 else 5 end) then return 'limit'; end if;
  insert into news.ai_requests(url,mode,day_kst) values(article,chosen,today);
  return chosen;
end;
$$;
revoke all on function news.ai_mode(text,text), news.reserve_ai(text,text) from public,anon,authenticated;
grant execute on function news.ai_mode(text,text), news.reserve_ai(text,text) to morse_news_ingest;
