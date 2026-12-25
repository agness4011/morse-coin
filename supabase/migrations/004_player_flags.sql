-- Apply after 001, 002 and 003. Keep the original matching logic private.
begin;
alter function public.morse_duel(text,text,uuid,int) set schema duel;
alter function public.morse_chat(text,text,uuid) set schema duel;
revoke all on function duel.morse_duel(text,text,uuid,int) from public, anon, authenticated;
revoke all on function duel.morse_chat(text,text,uuid) from public, anon, authenticated;

create function public.morse_duel(
  action text, val text default '', room uuid default null, turn int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  state jsonb := duel.morse_duel(action,val,room,turn);
  flags jsonb;
begin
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

-- Snapshot public labels only when joining from the updated chat screen.
-- Existing rooms and older clients keep their anonymous labels.
alter table duel.chats add column labels jsonb not null default '{}';
create function public.morse_chat(action text, val text default '', room uuid default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  state jsonb := duel.morse_chat(action,val,room);
  chat_id uuid := (state->>'room')::uuid;
  label jsonb;
  participants jsonb;
begin
  if chat_id is null then return state; end if;
  if action='join' and val='profile' then
    select jsonb_build_object('nick',p.nick,'country',a.country) into label
    from accounts a join players p on p.id=a.id where a.id=auth.uid();
    if label is not null then
      update chats set labels=labels || jsonb_build_object(state->>'side',label)
        where id=chat_id and auth.uid() in (a,b);
    end if;
  end if;
  select labels into participants from chats where id=chat_id and auth.uid() in (a,b);
  return state || jsonb_build_object('participants',participants);
end $$;

revoke all on function public.morse_duel(text,text,uuid,int) from public, anon;
revoke all on function public.morse_chat(text,text,uuid) from public, anon;
grant execute on function public.morse_duel(text,text,uuid,int) to authenticated;
grant execute on function public.morse_chat(text,text,uuid) to authenticated;
commit;
