-- Only return known application RPC names. Never expose statement text or parameters.
create function public.morse_query_performance()
returns jsonb language sql stable security definer set search_path = '' as $$
  with statements as (
    select substring(replace(s.query, '"', '') from 'public[.]([a-z_0-9]+)[(]') as rpc,
      s.calls, s.total_exec_time, s.max_exec_time, s.shared_blks_hit, s.shared_blks_read,
      s.temp_blks_written, s.stats_since
    from extensions.pg_stat_statements s
    join pg_roles r on r.oid=s.userid
    where s.dbid=(select oid from pg_database where datname=current_database())
      and s.toplevel and s.calls>0 and r.rolname in ('anon','authenticated','service_role')
  ), grouped as (
    select rpc, min(stats_since) as since, sum(calls) as calls,
      sum(total_exec_time) as total_ms, sum(total_exec_time)/sum(calls) as mean_ms,
      max(max_exec_time) as max_ms,
      100.0*sum(shared_blks_hit)/nullif(sum(shared_blks_hit)+sum(shared_blks_read),0) as hit_pct,
      sum(temp_blks_written) as temp_blocks
    from statements
    where rpc in ('morse_chat','morse_duel','morse_practice_duel','morse_release_waiting',
      'morse_presence','morse_live_counts','morse_study','morse_registration_attempt',
      'morse_admin_counts','morse_admin_members','morse_admin_news','submit_feedback',
      'record_api_sample','api_performance','claim_quiz_batch','save_quiz_batch')
    group by rpc
  )
  select jsonb_build_object('observed_at',now(),'queries',
    coalesce(jsonb_agg(to_jsonb(grouped) order by total_ms desc,rpc),'[]')) from grouped;
$$;
revoke all on function public.morse_query_performance() from public,anon,authenticated;
grant execute on function public.morse_query_performance() to service_role;
