-- Reject legacy chat requests at the public RPC boundary. Keep existing room data intact.
begin;
create or replace function public.morse_duel(
  action text, val text default '', room uuid default null, turn int default null,
  difficulty text default 'easy', letter_index int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  state jsonb;
  flags jsonb;
begin
  if action is null or action not in ('join','status','leave','answer') then
    return jsonb_build_object('error','unsupported duel action');
  end if;
  state := duel.morse_duel(action,val,room,turn,difficulty,letter_index) - 'messages';
  if state ? 'error' then return state; end if;
  -- Restrict lookup to the names already visible in this response.
  select jsonb_object_agg(p.nick,a.country) into flags
    from players p join accounts a on a.id=p.id
    where lower(p.nick) in (
      select lower(state->>'nick')
      union all select lower(state->>'opponent')
      union all select lower(item->>'nick') from jsonb_array_elements(state->'board') item
    );
  return state || jsonb_build_object('flags',coalesce(flags,'{}'::jsonb));
end $$;

commit;
