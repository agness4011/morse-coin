-- Run after 004. Existing rooms continue as single-letter games.
begin;
alter table duel.rooms
  add column difficulty text not null default 'easy' check (difficulty in ('easy','medium','hard')),
  add column progress jsonb not null default '{}',
  add column previous jsonb;

-- Only the current prompt is returned to clients. Never send the quiz key.
create table duel.questions (
  id int generated always as identity primary key,
  difficulty text not null,
  prompt text not null,
  answer text not null check (answer ~ '^[A-Z]{1,8}$')
);
revoke all on duel.questions from public, anon, authenticated;
insert into duel.questions(difficulty,prompt,answer)
  select 'easy',chr(64+n),chr(64+n) from generate_series(1,26) n order by n;
insert into duel.questions(difficulty,prompt,answer)
  select 'medium',word,word from unnest(string_to_array(
    'SUN SKY KEY MAP SEA STAR MOON COIN WAVE ECHO CODE TREE BELL SHIP BLUE BOOK RADIO LIGHT SPACE MUSIC TIGER GREEN HOTEL MORSE SIGNAL BRIDGE ROCKET PLANET', ' ')) word;
insert into duel.questions(difficulty,prompt,answer) values
  ('hard','서양 전설에서 날개와 비늘이 있고 불을 뿜는 동물은?','DRAGON'),
  ('hard','지구의 유일한 자연 위성은?','MOON'),
  ('hard','붉은 행성이라 불리는 태양계 행성은?','MARS'),
  ('hard','프랑스의 수도는?','PARIS'),
  ('hard','꿀벌이 꽃의 꿀로 만드는 달콤한 음식은?','HONEY'),
  ('hard','표준 건반이 88개이고 해머로 현을 치는 악기는?','PIANO'),
  ('hard','흑백 줄무늬가 있는 아프리카의 말과 동물은?','ZEBRA'),
  ('hard','원소 기호 O에 해당하는 원소는?','OXYGEN'),
  ('hard','원소 기호 Au에 해당하는 금속은?','GOLD'),
  ('hard','다리가 여덟 개이고 실로 그물을 치는 동물은?','SPIDER'),
  ('hard','화학식 H₂O로 나타내는 물질은?','WATER'),
  ('hard','몸 전체에 혈액을 내보내는 기관은?','HEART');

drop function public.morse_duel(text,text,uuid,int);
drop function duel.morse_duel(text,text,uuid,int);

create function duel.morse_duel(
  action text, val text default '', room uuid default null, turn int default null,
  difficulty text default 'easy', letter_index int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  me uuid := auth.uid();
  p players;
  r rooms;
  other players;
  result text := '';
  board jsonb;
  qn questions;
  side text;
  idx int;
  expected text;
  correct boolean;
  show_prompt boolean;
  codes constant text[] := string_to_array('.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..',' ');
begin
  if me is null then raise exception 'anonymous session required'; end if;
  -- Serialize queue changes. Live rounds are locked per room.
  if action = 'join' then
    if difficulty is null or difficulty not in ('easy','medium','hard') then
      return jsonb_build_object('error','난이도를 선택하세요.');
    end if;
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
      where q.phase='waiting' and q.difficulty=$5 and q.a<>me and u.seen>now()-interval '10 seconds'
      order by random() limit 1 for update of q;
    if found then
      update rooms set b=me, phase='live', question=(select x.id from questions x where x.difficulty=$5 order by random() limit 1),
        ready=clock_timestamp()+interval '2 seconds' where id=r.id returning * into r;
    else
      insert into rooms(a,difficulty) values(me,$5) returning * into r;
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
    else
      select * into strict qn from questions where id=r.question;
      side := case when r.a=me then 'a' else 'b' end;
      idx := coalesce((r.progress->side->>'count')::int,0);
      if r.difficulty='medium' and letter_index is distinct from idx then
        result := '라운드가 바뀌었습니다.';
      else
        update players set last_input=clock_timestamp() where id=me;
        if r.difficulty='hard' then
          select string_agg(codes[ascii(substr(qn.answer,i,1))-64],' ' order by i)
            into expected from generate_series(1,length(qn.answer)) i;
        else
          expected := codes[ascii(substr(qn.answer,idx+1,1))-64];
        end if;
        correct := val is not distinct from expected;
        if r.difficulty='medium' then
          if correct then idx:=idx+1; end if;
          update rooms set progress=jsonb_set(progress,array[side],
            jsonb_build_object('count',idx,'wrong',not correct))
            where id=r.id returning * into r;
        end if;
        if not correct then
          result := '오답입니다. 다시 도전하세요.';
        elsif r.difficulty='medium' and idx<length(qn.answer) then
          result := '정답';
        else
          if me=r.a then r.sa:=r.sa+1; else r.sb:=r.sb+1; end if;
          update players set points=points+1 where id=me;
          update rooms set sa=r.sa, sb=r.sb, last_winner=me,
            previous=jsonb_build_object('answer',qn.answer,'progress',r.progress), progress='{}',
            phase=case when greatest(r.sa,r.sb)=3 then 'done' else 'live' end,
            question=(select x.id from questions x where x.difficulty=r.difficulty
                      and x.id<>r.question order by random() limit 1),
            ready=clock_timestamp()+interval '2 seconds'
            where id=r.id returning * into r;
          result := '정답! +1점';
        end if;
      end if;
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
  show_prompt := r.phase='live' and clock_timestamp()>=r.ready;
  side := case when r.a=me then 'a' else 'b' end;
  if show_prompt then
    select * into strict qn from questions where id=r.question;
  else
    r.progress := r.previous->'progress';
  end if;
  return jsonb_build_object(
    'difficulty',r.difficulty,
    'myProgress',r.progress->side,
    'theirProgress',r.progress->(case when side='a' then 'b' else 'a' end),
    'solution',case when not show_prompt then r.previous->>'answer' end,
    'phase',coalesce(r.phase,'idle'),'room',r.id,'nick',p.nick,'points',coalesce(p.points,0),
    'opponent',other.nick,'mine',case when r.a=me then r.sa else r.sb end,
    'theirs',case when r.a=me then r.sb else r.sa end,'turn',r.sa+r.sb,
    'question',case when show_prompt then qn.prompt end,
    'length',case when show_prompt then length(qn.answer) end,
    'delay',greatest(0,extract(epoch from r.ready-clock_timestamp())*1000),
    'won',r.last_winner=me,'messages',r.messages,'board',board,'result',result);
end $$;
create function public.morse_duel(
  action text, val text default '', room uuid default null, turn int default null,
  difficulty text default 'easy', letter_index int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  state jsonb := duel.morse_duel(action,val,room,turn,difficulty,letter_index);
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

revoke all on function duel.morse_duel(text,text,uuid,int,text,int) from public, anon, authenticated;
revoke all on function public.morse_duel(text,text,uuid,int,text,int) from public, anon;
grant execute on function public.morse_duel(text,text,uuid,int,text,int) to authenticated;
commit;