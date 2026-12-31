alter table news.ai_requests add column if not exists cancel_token uuid unique;

-- Keep the original quota check and lock. Only tag a row inserted by this call.
create or replace function news.reserve_guarded(article text, wanted text, token uuid)
returns text language plpgsql security definer set search_path=pg_catalog as $$
declare
  chosen text;
begin
  chosen := news.reserve_ai(article,wanted);
  if chosen in ('headline','ko','en','both') then
    update news.ai_requests set cancel_token=token
      where id=currval(pg_get_serial_sequence('news.ai_requests','id'));
  end if;
  return chosen;
end;
$$;

create or replace function news.cancel_unsent(token uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform pg_advisory_xact_lock(330019,1);
  delete from news.ai_requests where cancel_token=token;
  return found;
end;
$$;
revoke all on function news.reserve_guarded(text,text,uuid), news.cancel_unsent(uuid)
  from public, anon, authenticated;
grant execute on function news.reserve_guarded(text,text,uuid), news.cancel_unsent(uuid)
  to morse_news_ingest;
