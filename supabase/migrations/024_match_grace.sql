begin;

create or replace function duel.score_duel(
  action text, val text default '', room uuid default null, turn int default null,
  difficulty text default 'easy', letter_index int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  selected_level text;
  wanted text;
  candidate rooms;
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
    if difficulty is null or difficulty not in ('easy','medium','hard','quick') then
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
    if (r.phase='waiting' and p.seen<=now()-interval '60 seconds')
       or (r.phase='live' and least(p.seen,other.seen)<now()-interval '25 seconds') then
      update rooms set phase='left' where id=r.id returning * into r;
    end if;
  end if;
  -- Only an explicit quick join broadens a selected level. Heartbeats use the stored level.
  if r.phase='waiting' and action='join' and $5='quick' and r.difficulty<>'quick' then
    update rooms set difficulty='quick' where id=r.id returning * into r;
  end if;
  if (action='join' and coalesce(r.phase,'')<>'live')
     or (action='status' and r.phase='waiting' and pg_try_advisory_xact_lock(702541)) then
    wanted := case when r.phase='waiting' then r.difficulty else $5 end;
    select q.* into candidate from rooms q join players u on u.id=q.a and u.room_id=q.id
      where q.phase='waiting' and (wanted='quick' or q.difficulty in (wanted,'quick'))
        and q.a<>me and u.seen>now()-interval '30 seconds'
      order by q.queue_order limit 1 for update of q;
    if found then
      if r.phase='waiting' then
        update rooms set phase='left' where id=r.id;
      end if;
      selected_level := coalesce(nullif(candidate.difficulty,'quick'),nullif(wanted,'quick'),
        (array['easy','medium','hard'])[1+floor(random()*3)::int]);
      update rooms set b=me, phase='live', difficulty=selected_level,
        question=(select x.id from questions x where x.difficulty=selected_level order by random() limit 1),
        ready=clock_timestamp()+interval '2 seconds' where id=candidate.id returning * into r;
      -- Start the live disconnect timer at pairing, independent of queue age.
      update players set seen=now() where id in (r.a,me);
      update players set room_id=r.id where id=me;
    elsif r.phase is distinct from 'waiting' then
      insert into rooms(a,difficulty) values(me,wanted) returning * into r;
      update players set room_id=r.id where id=me;
    end if;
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

create or replace function duel.morse_chat(action text, val text default '', room uuid default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  me uuid := auth.uid();
  r chats;
  candidate chats;
  side text;
  feedback text := '';
  codes constant text[] := string_to_array('.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----. .-.-.- --..-- -...- -..-. ..--..',' ');
begin
  if me is null then raise exception 'session required'; end if;
  if action='join' then
    perform pg_advisory_xact_lock(702542);
    delete from chats where (b is null and seen_a<=now()-interval '60 seconds')
      or (b is not null and least(seen_a,seen_b)<now()-interval '30 seconds');
  end if;
  select * into r from chats where a=me or b=me for update;
  if r.id is not null and ((r.b is null and r.seen_a<=now()-interval '60 seconds')
      or (r.b is not null and least(r.seen_a,r.seen_b)<now()-interval '30 seconds')) then
    delete from chats where id=r.id;
    r:=null;
  end if;
  -- A heartbeat can return after the 30s matching window but before 60s expiry.
  -- Never wait for the queue lock while holding a row lock. Retry on the next poll.
  if action in ('status','join') and r.a=me and r.b is null and pg_try_advisory_xact_lock(702542) then
    select * into candidate from chats
      where b is null and a<>me and seen_a>now()-interval '30 seconds'
      order by seen_a desc,id limit 1 for update;
    if found then
      delete from chats where id=r.id;
      update chats set b=me, seen_a=now(), seen_b=now(),
        labels=case when r.labels ? 'a' then labels || jsonb_build_object('b',r.labels->'a') else labels end
        where id=candidate.id returning * into r;
    end if;
  end if;
  if action='join' and r.id is null then
    select * into r from chats where b is null and a<>me and seen_a>now()-interval '30 seconds'
      order by seen_a desc,id limit 1 for update;
    if found then
      update chats set b=me,seen_a=now(),seen_b=now() where id=r.id returning * into r;
    else
      insert into chats(a) values(me) returning * into r;
    end if;
  end if;
  if action='leave' and r.id=room then
    delete from chats where id=r.id;
    r:=null;
  end if;
  if r.id is null then return jsonb_build_object('phase','idle','room',null,'messages','[]'::jsonb); end if;
  side:=case when r.a=me then 'a' else 'b' end;
  if action='send' then
    if r.id is distinct from room or r.b is null then
      feedback:='채팅방이 변경됐어요.';
    elsif val is null or length(val)>360 or val !~ '^[.-]+( (/[ ])?[.-]+)*$'
       or not (string_to_array(replace(val,' / ',' '),' ') <@ codes)
       or cardinality(string_to_array(replace(val,' / ',' '),' '))>40 then
      feedback:='올바른 모스 부호를 40자 이내로 보내세요.';
    elsif (case when side='a' then r.sent_a else r.sent_b end)>now()-interval '400 milliseconds' then
      feedback:='잠시 후 다시 보내세요.';
    else
      update chats set messages=(case when jsonb_array_length(messages)>=30 then messages-0 else messages end)
        || jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'sender',side,'code',val)),
        sent_a=case when side='a' then now() else sent_a end,
        sent_b=case when side='b' then now() else sent_b end
        where id=r.id returning * into r;
    end if;
  end if;
  if side='a' and r.seen_a<now()-interval '3 seconds' then
    update chats set seen_a=now() where id=r.id;
  elsif side='b' and r.seen_b<now()-interval '3 seconds' then
    update chats set seen_b=now() where id=r.id;
  end if;
  return jsonb_build_object('phase',case when r.b is null then 'waiting' else 'live' end,
    'room',r.id,'side',side,'messages',r.messages,'feedback',feedback);
end $$;

commit;
