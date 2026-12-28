begin;

-- Serialize with joins. Never detach a player from a live or replacement room.
create function public.morse_release_waiting(mode text, room uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  me uuid := auth.uid();
  state jsonb;
begin
  if me is null or room is null then return false; end if;
  if mode='duel' then
    perform pg_advisory_xact_lock(702541);
    if not exists (select 1 from rooms where id=room and a=me and phase='waiting') then return false; end if;
    state := duel.score_duel('status');
    if state->>'phase'='waiting' and (state->>'room')::uuid=room then
      update players set room_id=null where id=me and room_id=room;
      delete from rooms where id=room and a=me and phase='waiting';
      return found;
    end if;
  elsif mode='chat' then
    perform pg_advisory_xact_lock(702542);
    if not exists (select 1 from chats where id=room and a=me and b is null) then return false; end if;
    state := duel.morse_chat('status');
    if state->>'phase'='waiting' and (state->>'room')::uuid=room then
      delete from chats where id=room and a=me and b is null;
      return found;
    end if;
  end if;
  return false;
end $$;
revoke all on function public.morse_release_waiting(text,uuid) from public, anon;
grant execute on function public.morse_release_waiting(text,uuid) to authenticated;

commit;
