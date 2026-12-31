create table duel.api_samples (
  recorded_at timestamptz not null default now(),
  endpoint text not null check (endpoint in ('presence','register','health','cron/quiz')),
  status smallint not null check (status between 100 and 599),
  elapsed_ms integer not null check (elapsed_ms >= 0),
  db_ms integer check (db_ms >= 0)
);
create index api_samples_time on duel.api_samples(recorded_at);
alter table duel.api_samples enable row level security;
revoke all on duel.api_samples from public, anon, authenticated;

create function public.record_api_sample(endpoint text,status integer,elapsed_ms integer,db_ms integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into duel.api_samples(endpoint,status,elapsed_ms,db_ms) values ($1,$2,$3,$4);
  if endpoint='health' then
    delete from duel.api_samples where recorded_at < now()-interval '30 days';
  end if;
end;
$$;

create function public.api_performance(hours integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  with samples as (
    select *, date_bin(case hours when 1 then interval '1 minute'
      when 24 then interval '30 minutes' else interval '3 hours' end,
      recorded_at,now()) as bucket
    from duel.api_samples
    where hours in (1,24,168) and recorded_at >= now()-make_interval(hours=>hours)
      and recorded_at > now()-interval '30 days' and recorded_at < now()
  ), stats as (
    select endpoint,bucket,count(*) as requests,
      count(*) filter (where status between 400 and 499) as client_errors,
      count(*) filter (where status>=500) as failures,
      percentile_disc(array[0.5,0.95,0.99]) within group(order by elapsed_ms) as latency,
      percentile_disc(0.95) within group(order by db_ms) as db_p95
    from samples group by grouping sets ((endpoint),(bucket))
  )
  select jsonb_build_object(
    'routes',coalesce(jsonb_agg(to_jsonb(stats) order by requests desc,endpoint)
      filter(where endpoint is not null),'[]'),
    'trend',coalesce(jsonb_agg(jsonb_build_object('time',extract(epoch from bucket)*1000,
      'value',latency[2],'requests',requests) order by bucket) filter(where bucket is not null),'[]')
  ) from stats;
$$;
revoke all on function public.record_api_sample(text,integer,integer,integer),public.api_performance(integer)
  from public,anon,authenticated;
grant execute on function public.record_api_sample(text,integer,integer,integer),public.api_performance(integer)
  to service_role;
