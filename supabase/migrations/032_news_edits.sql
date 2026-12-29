create table if not exists news.summary_edits (
  url text not null,
  model text not null,
  prompt_version text not null,
  lang text not null check (lang in ('ko','en')),
  body text not null check (length(body) between 1 and 600 and body ~ '[^[:space:]]'),
  revision uuid not null default gen_random_uuid(),
  edited_at timestamptz not null default now(),
  primary key (url, model, prompt_version, lang),
  foreign key (url, model, prompt_version) references news.summaries
);
alter table news.summary_edits enable row level security;
revoke all on news.summary_edits from public, anon, authenticated, morse_news_ingest;

create or replace view news.current_drafts as
  with drafts as (
    select distinct on (s.url,d.lang) s.url,d.lang,d.body as original,
      coalesce(e.body,d.body) as body,s.model,s.prompt_version,s.created_at,s.body_source,
      e.edited_at,e.revision
    from news.summaries s
    cross join lateral (values ('ko',s.summary_ko),('en',s.summary_en)) d(lang,body)
    left join news.summary_edits e on e.url=s.url and e.model=s.model
      and e.prompt_version=s.prompt_version and e.lang=d.lang
    where d.body is not null
    order by s.url,d.lang,s.created_at desc,s.imported_at desc,s.model,s.prompt_version
  )
  select url,jsonb_object_agg(lang,to_jsonb(drafts)-'url'-'lang'-'revision') drafts,
    -- Preserve existing decisions until the first edit.
    encode(sha256(convert_to(jsonb_object_agg(lang,
      case when revision is null then jsonb_build_array(model,prompt_version)
           else jsonb_build_array(model,prompt_version,revision) end)::text,'UTF8')),'hex') draft_id
  from drafts group by url;

create or replace function public.morse_edit_news(article_url text, expected_draft text,
  expected_revision uuid, target_lang text, new_body text)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $$
declare
  draft jsonb;
begin
  perform 1 from news.articles where url=article_url for update;
  select drafts->target_lang into draft from news.current_drafts
    where url=article_url and draft_id=expected_draft;
  if draft is null or expected_revision is distinct from
    (select revision from news.reviews where url=article_url and draft_id=expected_draft)
  then return false; end if;
  if draft->>'body'=new_body then return true; end if;
  insert into news.summary_edits(url,model,prompt_version,lang,body)
    values(article_url,draft->>'model',draft->>'prompt_version',target_lang,new_body)
    on conflict (url,model,prompt_version,lang) do update
      set body=excluded.body,revision=excluded.revision,edited_at=excluded.edited_at;
  return true;
end;
$$;
revoke all on function public.morse_edit_news(text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.morse_edit_news(text,text,uuid,text,text) to service_role;
