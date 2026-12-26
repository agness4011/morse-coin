begin;
alter table duel.live_tabs add column member boolean;

-- The original five-argument RPC stays callable during a rolling deployment.
create function public.morse_presence(p_browser uuid,p_tab uuid,p_revision bigint,p_page text,p_focus boolean,p_member boolean)
returns void language plpgsql security definer set search_path=pg_catalog,duel as $$
begin
  perform public.morse_presence(p_browser,p_tab,p_revision,p_page,p_focus);
  update live_tabs set member=p_member
    where browser_id=p_browser and tab_id=p_tab and revision=p_revision
      and member is distinct from p_member;
end $$;
revoke all on function public.morse_presence(uuid,uuid,bigint,text,boolean,boolean) from public,anon,authenticated;
grant execute on function public.morse_presence(uuid,uuid,bigint,text,boolean,boolean) to service_role;

create or replace function public.morse_live_counts() returns jsonb
language sql stable security definer set search_path=pg_catalog,duel as $$
  with active as (
    select distinct on (browser_id) page,member from live_tabs
    where page is not null and seen_at>now()-interval '45 seconds'
    order by browser_id,selected_at desc,tab_id
  ), breakdown as (
    select page,count(*) as visitors,count(*) filter(where member) as members,
      count(*) filter(where not member) as guests from active group by page
  )
  select jsonb_build_object(
    'total',coalesce(sum(visitors),0),
    'pages',coalesce(jsonb_object_agg(page,visitors),'{}'::jsonb),
    'member',jsonb_build_object('total',coalesce(sum(members),0),'pages',coalesce(jsonb_object_agg(page,members),'{}'::jsonb)),
    'guest',jsonb_build_object('total',coalesce(sum(guests),0),'pages',coalesce(jsonb_object_agg(page,guests),'{}'::jsonb)),
    'peak',greatest(coalesce(sum(visitors),0),
      (select peak from daily_peaks where day=(now() at time zone 'Asia/Seoul')::date))
  ) from breakdown
$$;
commit;
