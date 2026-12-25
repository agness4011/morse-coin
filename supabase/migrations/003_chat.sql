-- Anonymous 1:1 Morse conversations, independent of scored duels.
create table duel.chats (
  id uuid primary key default gen_random_uuid(),
  a uuid not null unique,
  b uuid unique,
  seen_a timestamptz not null default now(),
  seen_b timestamptz,
  sent_a timestamptz,
  sent_b timestamptz,
  messages jsonb not null default '[]',
  check (a<>b)
);

create function public.morse_chat(action text, val text default '', room uuid default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  me uuid := auth.uid();
  r chats;
  side text;
  feedback text := '';
  codes constant text[] := string_to_array('.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----. .-.-.- --..-- -...- -..-. ..--..',' ');
begin
  if me is null then raise exception 'session required'; end if;
  if action='join' then
    perform pg_advisory_xact_lock(702542);
    delete from chats where least(seen_a,seen_b)<now()-interval '30 seconds';
  end if;
  select * into r from chats where a=me or b=me for update;
  if r.id is not null and least(r.seen_a,r.seen_b)<now()-interval '30 seconds' then
    delete from chats where id=r.id;
    r:=null;
  end if;
  if action='join' and r.id is null then
    select * into r from chats where b is null and a<>me and seen_a>now()-interval '10 seconds'
      order by random() limit 1 for update;
    if found then
      update chats set b=me,seen_b=now() where id=r.id returning * into r;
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
revoke all on function public.morse_chat(text,text,uuid) from public, anon;
grant execute on function public.morse_chat(text,text,uuid) to authenticated;
