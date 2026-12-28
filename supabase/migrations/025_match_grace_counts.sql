begin;

create or replace function public.morse_admin_counts() returns jsonb
language sql stable security definer set search_path = pg_catalog, duel as $$
  select jsonb_build_object(
    'duels', d.live, 'duelQueue', d.waiting,
    'duelQueueByDifficulty', jsonb_build_object('easy',d.easy,'medium',d.medium,'hard',d.hard,'quick',d.quick),
    'chats', c.live, 'chatQueue', c.waiting,
    'members', (select count(*) from accounts)
  ) from (
    select count(*) filter (where r.phase='live' and least(a.seen,b.seen)>now()-interval '25 seconds') live,
      count(*) filter (where active.waiting) waiting,
      count(*) filter (where active.waiting and r.difficulty='easy') easy,
      count(*) filter (where active.waiting and r.difficulty='medium') medium,
      count(*) filter (where active.waiting and r.difficulty='hard') hard,
      count(*) filter (where active.waiting and r.difficulty='quick') quick
    from rooms r join players a on a.id=r.a left join players b on b.id=r.b
    cross join lateral (select r.phase='waiting' and a.room_id=r.id and a.seen>now()-interval '30 seconds' as waiting) active
    where r.phase in ('waiting','live')
  ) d cross join (
    select count(*) filter (where b is not null and least(seen_a,seen_b)>now()-interval '30 seconds') live,
      count(*) filter (where b is null and seen_a>now()-interval '30 seconds') waiting
    from chats
  ) c
$$;
revoke all on function public.morse_admin_counts() from public, anon, authenticated;
grant execute on function public.morse_admin_counts() to service_role;

commit;
