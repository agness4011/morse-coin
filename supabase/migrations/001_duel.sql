create schema if not exists duel;
revoke all on schema duel from public;

create table duel.players (
  id uuid primary key,
  nick text not null,
  points int not null default 0,
  seen timestamptz not null default now(),
  last_input timestamptz,
  room_id uuid
);
create unique index nick_unique on duel.players(lower(nick));
create table duel.rooms (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references duel.players,
  b uuid references duel.players,
  sa int not null default 0,
  sb int not null default 0,
  question int,
  ready timestamptz,
  phase text not null default 'waiting',
  last_winner uuid,
  messages jsonb not null default '[]'
);
create index waiting_rooms on duel.rooms(phase) where phase = 'waiting';

create function public.morse_duel(
  action text, val text default '', room uuid default null, turn int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  me uuid := auth.uid();
  p players;
  r rooms;
  other players;
  result text := '';
  board jsonb;
  codes constant text[] := string_to_array('.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..',' ');
begin
  if me is null then raise exception 'anonymous session required'; end if;
  -- Serialize queue changes. Live rounds are locked per room.
  if action = 'join' then
    perform pg_advisory_xact_lock(702541);
    if val is null or val !~ '^[A-Za-z0-9가-힣_]{2,12}$' then
      return jsonb_build_object('error','닉네임은 한글, 영문, 숫자, 밑줄 2~12자로 입력하세요.');
    end if;
    if exists(select 1 from players where lower(nick)=lower(val) and id<>me) then
      return jsonb_build_object('error','이미 사용 중인 닉네임입니다.');
    end if;
    insert into players(id,nick) values(me,val)
      on conflict(id) do update set nick=excluded.nick;
  end if;
  select * into p from players where id=me;
  select * into r from rooms where id=p.room_id and me in (a,b) for update;
  if r.phase in ('waiting','live') then
    select * into other from players where id=case when r.a=me then r.b else r.a end;
    if least(p.seen, other.seen) < now()-interval '25 seconds' then
      update rooms set phase='left' where id=r.id returning * into r;
    end if;
  end if;
  if action='join' and coalesce(r.phase,'') not in ('waiting','live') then
    select q.* into r from rooms q join players u on u.id=q.a
      where q.phase='waiting' and q.a<>me and u.seen>now()-interval '10 seconds'
      order by random() limit 1 for update of q;
    if found then
      update rooms set b=me, phase='live', question=1+floor(random()*26)::int,
        ready=clock_timestamp()+interval '2 seconds' where id=r.id returning * into r;
    else
      insert into rooms(a) values(me) returning * into r;
    end if;
    update players set room_id=r.id where id=me;
  elsif action='leave' and r.id=room then
    if r.phase in ('waiting','live') then
      update rooms set phase='left' where id=r.id;
    end if;
    update players set room_id=null where id=me;
    r := null;
  elsif action in ('answer','chat') and r.id=room and r.phase='live' then
    if p.last_input>clock_timestamp()-interval '180 milliseconds' then
      result := '잠시 후 다시 보내세요.';
    elsif action='chat' then
      if val=any(codes) then
        update rooms set messages=(case when jsonb_array_length(messages)>=12
          then messages-0 else messages end) ||
          jsonb_build_array(jsonb_build_object('nick',p.nick,'code',val))
          where id=r.id returning * into r;
        update players set last_input=clock_timestamp() where id=me;
        result := '전송 완료';
      end if;
    elsif turn is distinct from r.sa+r.sb or clock_timestamp()<r.ready then
      result := '라운드가 바뀌었습니다.';
    elsif val is distinct from codes[r.question] then
      update players set last_input=clock_timestamp() where id=me;
      result := '오답입니다. 다시 도전하세요.';
    else
      if me=r.a then r.sa:=r.sa+1; else r.sb:=r.sb+1; end if;
      update players set points=points+1, last_input=clock_timestamp() where id=me;
      update rooms set sa=r.sa, sb=r.sb, last_winner=me,
        phase=case when greatest(r.sa,r.sb)=3 then 'done' else 'live' end,
        question=1+((r.question+floor(random()*25)::int)%26),
        ready=clock_timestamp()+interval '2 seconds'
        where id=r.id returning * into r;
      result := '정답! +1점';
    end if;
  end if;
  if p.id is not null then
    if p.seen < now()-interval '3 seconds' then
      update players set seen=now() where id=me;
    end if;
    select * into p from players where id=me;
  end if;
  select * into other from players where id=case when r.a=me then r.b else r.a end;
  select coalesce(jsonb_agg(t),'[]') into board from (
    select nick,points,rank() over(order by points desc) as place
    from players where points>0 order by points desc,nick limit 10
  ) t;
  return jsonb_build_object(
    'phase',coalesce(r.phase,'idle'),'room',r.id,'nick',p.nick,'points',coalesce(p.points,0),
    'opponent',other.nick,'mine',case when r.a=me then r.sa else r.sb end,
    'theirs',case when r.a=me then r.sb else r.sa end,'turn',r.sa+r.sb,
    'question',case when r.phase='live' and clock_timestamp()>=r.ready then chr(64+r.question) end,
    'delay',greatest(0,extract(epoch from r.ready-clock_timestamp())*1000),
    'won',r.last_winner=me,'messages',r.messages,'board',board,'result',result);
end $$;
revoke all on function public.morse_duel(text,text,uuid,int) from public;
grant execute on function public.morse_duel(text,text,uuid,int) to authenticated;
