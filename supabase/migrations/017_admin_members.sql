-- Ten members and one lookahead row for the dashboard.
create or replace function public.morse_admin_members(start_at integer)
returns table(username text, country text)
language sql stable security definer set search_path = pg_catalog
as $$
  select a.username, a.country
  from duel.accounts as a
  order by a.username
  limit 11 offset greatest(start_at, 0)
$$;

revoke all on function public.morse_admin_members(integer) from public, anon, authenticated;
grant execute on function public.morse_admin_members(integer) to service_role;
