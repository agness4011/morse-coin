begin;

create table duel.live_tabs (
  browser_id uuid not null,
  tab_id uuid not null,
  revision bigint not null,
  page text check (page in ('/','/lesson','/practice','/duel','/chat','/guide','/coin')),
  selected_at timestamptz not null,
  seen_at timestamptz not null,
  primary key (browser_id,tab_id)
);
create index live_tabs_seen on duel.live_tabs(seen_at);
create table duel.daily_peaks (
  day date primary key,
  peak integer not null
);
revoke all on duel.live_tabs, duel.daily_peaks from public, anon, authenticated;

create function public.morse_presence(p_browser uuid,p_tab uuid,p_revision bigint,p_page text,p_focus boolean)
returns void language plpgsql security definer set search_path=pg_catalog,duel as $$
declare
  stamp timestamptz := clock_timestamp();
  today date := (stamp at time zone 'Asia/Seoul')::date;
  ttl constant interval := interval '45 seconds';
  carried integer := 0;
  total integer;
begin
  -- Routine heartbeats cannot raise the peak. Avoid serializing or counting them.
  if p_page is not null and exists(select 1 from daily_peaks where day=today) then
    update live_tabs set seen_at=stamp,revision=p_revision,page=p_page,
      selected_at=case when p_focus or page<>p_page then stamp else selected_at end
    where browser_id=p_browser and tab_id=p_tab and revision<p_revision
      and page is not null and seen_at>stamp-ttl;
    if found then return; end if;
  end if;

  perform pg_advisory_xact_lock(702549);
  stamp := clock_timestamp();
  today := (stamp at time zone 'Asia/Seoul')::date;
  if not exists(select 1 from daily_peaks where day=today) then
    -- Preserve visitors spanning midnight, even if the first event is a departure.
    select count(distinct browser_id) into carried from live_tabs
      where page is not null and seen_at>(today::timestamp at time zone 'Asia/Seoul')-ttl;
    insert into daily_peaks values(today,carried);
  end if;
  delete from live_tabs where seen_at<stamp-interval '2 minutes';
  -- Keep a short-lived tombstone so a late heartbeat cannot undo a departure.
  insert into live_tabs as t values(p_browser,p_tab,p_revision,p_page,stamp,stamp)
    on conflict(browser_id,tab_id) do update set revision=p_revision,page=p_page,
      selected_at=stamp,seen_at=stamp where t.revision<p_revision;
  if found and p_page is not null then
    select count(distinct browser_id) into total from live_tabs where page is not null and seen_at>stamp-ttl;
    update daily_peaks set peak=total where day=today and peak<total;
  end if;
end $$;

create function public.morse_live_counts() returns jsonb
language sql stable security definer set search_path=pg_catalog,duel as $$
  with active as (
    select distinct on (browser_id) page from live_tabs
    where page is not null and seen_at>now()-interval '45 seconds'
    order by browser_id,selected_at desc,tab_id
  ), breakdown as (
    select page,count(*) as visitors from active group by page
  )
  select jsonb_build_object(
    'total',coalesce(sum(visitors),0),
    'pages',coalesce(jsonb_object_agg(page,visitors),'{}'::jsonb),
    'peak',greatest(coalesce(sum(visitors),0),
      (select peak from daily_peaks where day=(now() at time zone 'Asia/Seoul')::date))
  ) from breakdown
$$;
revoke all on function public.morse_presence(uuid,uuid,bigint,text,boolean), public.morse_live_counts() from public,anon,authenticated;
grant execute on function public.morse_presence(uuid,uuid,bigint,text,boolean), public.morse_live_counts() to service_role;

commit;
