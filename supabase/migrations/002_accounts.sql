-- Run once, after 001_duel.sql.
create table duel.accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  country text not null check (country ~ '^[A-Z]{2}$'),
  learned text not null default '',
  history jsonb not null default '[]',
  lesson int not null default 1 check (lesson between 1 and 40)
);

-- Only the server can set raw_app_meta_data. Reserve the nickname in the
-- same transaction as the anonymous-to-permanent Auth conversion.
create function duel.register_member() returns trigger
language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  profile jsonb := new.raw_app_meta_data->'morse';
  nickname text := profile->>'nick';
begin
  if profile is null or profile is not distinct from old.raw_app_meta_data->'morse' then
    return new;
  end if;
  if old.raw_app_meta_data->'morse' is not null or new.is_anonymous or nickname is null
     or nickname !~ '^[A-Za-z0-9가-힣_]{2,12}$' then
    raise exception 'invalid membership change';
  end if;
  perform pg_advisory_xact_lock(702541);
  insert into players(id,nick) values(new.id,nickname)
    on conflict(id) do update set nick=excluded.nick;
  insert into accounts(id,username,country)
    values(new.id,profile->>'username',profile->>'country');
  return new;
end $$;
create trigger register_morse_member after update on auth.users
for each row execute function duel.register_member();

create function duel.keep_member_name() returns trigger
language plpgsql security definer set search_path = pg_catalog, duel as $$
begin
  if new.nick <> old.nick and exists(select 1 from accounts where id=old.id) then
    raise exception 'member nickname is fixed';
  end if;
  return new;
end $$;
create trigger keep_member_name before update of nick on duel.players
for each row execute function duel.keep_member_name();

create function public.morse_study(
  owner_id uuid, marks text default '', attempts jsonb default '[]', stage int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  a accounts;
  entry jsonb;
  player players;
begin
  if auth.uid() is null or owner_id is distinct from auth.uid() then
    raise exception 'invalid user';
  end if;
  select * into player from players where id=owner_id;
  if coalesce((auth.jwt()->>'is_anonymous')::boolean,true) then
    return jsonb_build_object('nick',player.nick);
  end if;
  select * into strict a from accounts where id=owner_id for update;
  if marks is null or marks !~ '^[A-Z]{0,26}$' or attempts is null
     or jsonb_typeof(attempts)<>'array' or jsonb_array_length(attempts)>50
     or octet_length(attempts::text)>16000 then raise exception 'invalid data'; end if;
  for entry in select value from jsonb_array_elements(attempts) loop
    if not coalesce(jsonb_typeof(entry->'level')='number' and (entry->>'level')::int between 1 and 40
      and jsonb_typeof(entry->'score')='number' and (entry->>'score')::int between 0 and 100
      and jsonb_typeof(entry->'speed')='number' and (entry->>'speed')::int between 5 and 50
      and jsonb_typeof(entry->'effective')='number' and (entry->>'effective')::int between 3 and 50,false)
    then raise exception 'invalid attempt'; end if;
  end loop;
  if marks<>'' or attempts<>'[]' or stage is not null then
    update accounts set learned=(
      select coalesce(string_agg(distinct ch,'' order by ch),'')
      from regexp_split_to_table(a.learned||marks,'') as ch
    ), history=(
      select coalesce(jsonb_agg(value order by ordinality),'[]')
      from jsonb_array_elements(attempts||a.history) with ordinality where ordinality<=50
    ), lesson=coalesce(stage,a.lesson) where id=owner_id returning * into a;
  end if;
  return to_jsonb(a) || jsonb_build_object('nick',player.nick,'points',player.points);
end $$;
revoke all on function public.morse_study(uuid,text,jsonb,int) from public;
grant execute on function public.morse_study(uuid,text,jsonb,int) to authenticated;
