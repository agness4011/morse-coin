begin;

alter table duel.practice_rounds
  add column previous_progress jsonb,
  add column final_result jsonb;

create or replace function public.morse_practice_duel(
  action text, room uuid, turn int default null, val text default '', letter_index int default null
) returns jsonb language plpgsql security definer set search_path=pg_catalog,duel as $$
declare
  me uuid := auth.uid();
  r practice_rounds;
  q questions;
  level_choice text;
  answer_code text;
  result text := '';
  current_time_at timestamptz;
  round_won boolean;
  finished boolean := false;
  showing boolean;
  points_now int;
  board jsonb;
  response jsonb;
  codes constant text[] := string_to_array('.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..',' ');
begin
  if me is null or room is null then return null; end if;
  if action='start' then
    perform pg_advisory_xact_lock(702541);
    select difficulty into level_choice from rooms where id=room and a=me and phase='waiting';
    if not found or not public.morse_release_waiting('duel',room) then return null; end if;
    if level_choice='quick' then
      level_choice := (array['easy','medium','hard'])[1+floor(random()*3)::int];
    end if;
    delete from practice_rounds where owner_id=me or expires_at<=now();
    r.owner_id:=me;
    r.session_id:=room;
    r.level:=level_choice;
    r.mine:=0;
    r.theirs:=0;
    r.expires_at:=now()+interval '10 minutes';
  else
    select * into r from practice_rounds where owner_id=me and session_id=room for update;
    if not found then return null; end if;
    if action='leave' or r.expires_at<=now() then
      delete from practice_rounds where owner_id=me;
      return null;
    end if;
    -- A stored result means settlement committed. Never score this session again.
    if r.final_result is not null then
      return case when action='status' then r.final_result end;
    end if;
    select * into strict q from questions where id=r.question_id;
    current_time_at:=clock_timestamp();
    if current_time_at>=r.deadline then
      round_won:=false;
    elsif action='answer' and turn=r.mine+r.theirs and current_time_at>=r.ready_at
        and (r.level<>'medium' or letter_index=r.progress)
        and (r.last_input is null or current_time_at-r.last_input>=interval '180 milliseconds') then
      r.last_input:=current_time_at;
      if r.level='hard' then
        select string_agg(codes[ascii(substr(q.answer,i,1))-64],' ' order by i)
          into answer_code from generate_series(1,length(q.answer)) i;
      else
        answer_code:=codes[ascii(substr(q.answer,r.progress+1,1))-64];
      end if;
      r.wrong:=val is distinct from answer_code;
      if r.wrong then
        result:='오답입니다. 다시 도전하세요.';
      elsif r.level='medium' and r.progress+1<length(q.answer) then
        r.progress:=r.progress+1;
        result:='정답!';
      else
        round_won:=true;
      end if;
    end if;
    if round_won is not null then
      r.mine:=r.mine+round_won::int;
      r.theirs:=r.theirs+(not round_won)::int;
      r.previous:=q.answer;
      r.previous_progress:=jsonb_build_object(
        'myProgress',jsonb_build_object('count',case when round_won then length(q.answer) else r.progress end,'wrong',r.wrong),
        'theirProgress',jsonb_build_object('count',case when not round_won then length(q.answer) else
          greatest(0,floor(length(q.answer)*extract(epoch from current_time_at-r.ready_at)/extract(epoch from r.deadline-r.ready_at))) end,'wrong',false)
      );
      r.won:=round_won;
      finished:=greatest(r.mine,r.theirs)=3;
    end if;
  end if;

  if finished then
    if r.mine=3 then
      update players set points=points+3 where id=me returning points into points_now;
      select coalesce(jsonb_agg(t),'[]') into board from (
        select nick,points,rank() over(order by points desc) as place
        from players where points>0 order by points desc,nick limit 10
      ) t;
    end if;
  elsif action='start' or round_won is not null then
    select * into strict q from questions where difficulty=r.level and id is distinct from r.question_id
      order by random() limit 1;
    r.question_id:=q.id;
    r.progress:=0;
    r.wrong:=false;
    r.ready_at:=clock_timestamp()+interval '1.8 seconds';
    r.deadline:=r.ready_at+interval '1 second' *
      (case r.level when 'easy' then 5.5 when 'medium' then 3.2*length(q.answer) else 12+3.5*length(q.answer) end)
      * (0.9+random()*0.4+0.15*(r.theirs-r.mine));
    insert into practice_rounds select r.*
      on conflict(owner_id) do update set mine=r.mine,theirs=r.theirs,question_id=r.question_id,
        progress=0,wrong=false,ready_at=r.ready_at,deadline=r.deadline,previous=r.previous,previous_progress=r.previous_progress,won=r.won;
  elsif action='answer' then
    update practice_rounds set progress=r.progress,wrong=r.wrong,last_input=r.last_input where owner_id=me;
  end if;
  showing:=not finished and clock_timestamp()>=r.ready_at;
  response:=jsonb_build_object(
    'phase',case when finished then 'done' else 'live' end,'difficulty',r.level,
    'turn',r.mine+r.theirs,'mine',r.mine,'theirs',r.theirs,'won',r.won,'result',result,
    'question',case when showing then q.prompt end,'localized',case when showing then q.translations end,
    'length',case when showing then length(q.answer) end,'solution',case when not showing then r.previous end,
    'delay',greatest(0,extract(epoch from r.ready_at-clock_timestamp())*1000),
    'myProgress',jsonb_build_object('count',r.progress,'wrong',r.wrong),
    'theirProgress',jsonb_build_object('count',greatest(0,least(length(q.answer),
      floor(length(q.answer)*extract(epoch from clock_timestamp()-r.ready_at)/extract(epoch from r.deadline-r.ready_at)))),'wrong',false)
  ) || case when points_now is null then '{}'::jsonb else jsonb_build_object('points',points_now,'board',board) end;
  if not showing and r.previous_progress is not null then
    response:=response || r.previous_progress;
  end if;
  if finished then
    -- Cache the exact scoreboard and settlement under the existing row lock.
    update practice_rounds set final_result=response,expires_at=now()+interval '2 minutes'
      where owner_id=me and session_id=room;
  end if;
  return response;
end $$;
revoke all on function public.morse_practice_duel(text,uuid,int,text,int) from public,anon;
grant execute on function public.morse_practice_duel(text,uuid,int,text,int) to authenticated;
commit;
