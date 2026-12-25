-- Run after 002_accounts.sql. Keep daily totals independent of the 50-entry history.
begin;
alter table duel.accounts add column activity jsonb not null default '{}';

alter function public.morse_study(uuid,text,jsonb,int) set schema duel;
revoke all on function duel.morse_study(uuid,text,jsonb,int) from public, anon, authenticated;

create function public.morse_study(
  owner_id uuid, marks text default '', attempts jsonb default '[]',
  stage int default null, daily_counts jsonb default '{}'
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  -- The original function verifies the owner and locks the member row.
  state jsonb := duel.morse_study(owner_id,marks,attempts,stage);
  totals jsonb := state->'activity';
  item record;
begin
  if totals is null or daily_counts='{}' then return state; end if;
  if daily_counts is null or jsonb_typeof(daily_counts)<>'object'
    or octet_length(daily_counts::text)>100000 or attempts='[]' then
    raise exception 'invalid daily activity';
  end if;
  for item in select * from jsonb_each(daily_counts) loop
    if item.key !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or item.key::date not between date '2020-01-01' and current_date+1
      or jsonb_typeof(item.value)<>'number' or item.value::text !~ '^[1-9][0-9]{0,5}$'
    then raise exception 'invalid daily activity'; end if;
    totals := jsonb_set(totals,array[item.key],
      to_jsonb(coalesce((totals->>item.key)::int,0)+item.value::int));
  end loop;
  update accounts set activity=totals where id=owner_id;
  return jsonb_set(state,'{activity}',totals);
end $$;
revoke all on function public.morse_study(uuid,text,jsonb,int,jsonb) from public, anon;
grant execute on function public.morse_study(uuid,text,jsonb,int,jsonb) to authenticated;
commit;
