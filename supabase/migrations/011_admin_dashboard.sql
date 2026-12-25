begin;

create index if not exists active_duel_rooms on duel.rooms(phase) where phase in ('waiting','live');

create function public.morse_admin_counts() returns jsonb
language sql stable security definer set search_path = pg_catalog, duel as $$
  select jsonb_build_object(
    'duels', d.live, 'duelQueue', d.waiting,
    'chats', c.live, 'chatQueue', c.waiting,
    'members', (select count(*) from accounts)
  ) from (
    select count(*) filter (where r.phase='live' and least(a.seen,b.seen)>now()-interval '25 seconds') live,
      count(*) filter (where r.phase='waiting' and a.seen>now()-interval '10 seconds') waiting
    from rooms r join players a on a.id=r.a left join players b on b.id=r.b
    where r.phase in ('waiting','live')
  ) d cross join (
    select count(*) filter (where b is not null and least(seen_a,seen_b)>now()-interval '30 seconds') live,
      count(*) filter (where b is null and seen_a>now()-interval '10 seconds') waiting
    from chats
  ) c
$$;
revoke all on function public.morse_admin_counts() from public, anon, authenticated;
grant execute on function public.morse_admin_counts() to service_role;

commit;
