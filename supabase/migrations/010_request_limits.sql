begin;

create table duel.request_limits (
  owner_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  started timestamptz not null,
  hits int not null,
  primary key (owner_id, bucket)
);
revoke all on duel.request_limits from public, anon, authenticated;

-- Serialize concurrent attempts per account and action across all server instances.
create function duel.allow_request(bucket_name text, maximum int, period interval)
returns boolean language plpgsql set search_path = pg_catalog, duel as $$
begin
  insert into request_limits as r values (auth.uid(), bucket_name, clock_timestamp(), 1)
  on conflict (owner_id, bucket) do update set
    hits = case when r.started <= excluded.started - period then 1 else r.hits + 1 end,
    started = case when r.started <= excluded.started - period then excluded.started else r.started end
  where r.hits < maximum or r.started <= excluded.started - period;
  return found;
end $$;
revoke all on function duel.allow_request(text,int,interval) from public, anon, authenticated;

create function public.morse_registration_attempt() returns boolean
language sql security definer set search_path = pg_catalog as $$
  select duel.allow_request('registration',5,interval '10 minutes')
$$;
revoke all on function public.morse_registration_attempt() from public, anon;
grant execute on function public.morse_registration_attempt() to authenticated;

alter function public.morse_chat(text,text,uuid) rename to limited_chat_impl;
alter function public.limited_chat_impl(text,text,uuid) set schema duel;
revoke all on function duel.limited_chat_impl(text,text,uuid) from public, anon, authenticated;

create function public.morse_chat(
  action text, val text default '', room uuid default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
begin
  if action='join' then
    if not duel.allow_request('chat_join',10,interval '1 minute') then
      return jsonb_build_object('feedback','잠시 후 다시 시도해 주세요. 매칭은 1분에 10회까지 가능합니다.');
    end if;
  elsif action='send' then
    if not duel.allow_request('chat_send',60,interval '1 minute') then
      return jsonb_build_object('feedback','메시지는 1분에 60회까지 보낼 수 있습니다.');
    end if;
  end if;
  return duel.limited_chat_impl(action,val,room);
end $$;
revoke all on function public.morse_chat(text,text,uuid) from public, anon;
grant execute on function public.morse_chat(text,text,uuid) to authenticated;

alter function public.morse_duel(text,text,uuid,int,text,int) rename to limited_duel_impl;
alter function public.limited_duel_impl(text,text,uuid,int,text,int) set schema duel;
revoke all on function duel.limited_duel_impl(text,text,uuid,int,text,int) from public, anon, authenticated;

create function public.morse_duel(
  action text, val text default '', room uuid default null, turn int default null,
  difficulty text default 'easy', letter_index int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
begin
  if action='join' then
    if not duel.allow_request('duel_join',10,interval '1 minute') then
      return jsonb_build_object('error','잠시 후 다시 시도해 주세요. 매칭은 1분에 10회까지 가능합니다.');
    end if;
  end if;
  return duel.limited_duel_impl(action,val,room,turn,difficulty,letter_index);
end $$;
revoke all on function public.morse_duel(text,text,uuid,int,text,int) from public, anon;
grant execute on function public.morse_duel(text,text,uuid,int,text,int) to authenticated;

commit;
