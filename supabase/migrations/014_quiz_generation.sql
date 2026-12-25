begin;
create table duel.quiz_runs(
  day date primary key,
  added int
);
revoke all on duel.quiz_runs from public,anon,authenticated;

-- Only one paid generation per Korean calendar day, even on duplicate cron delivery.
create function public.claim_quiz_batch() returns jsonb
language plpgsql security definer set search_path=pg_catalog,duel as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  insert into quiz_runs(day) values(today) on conflict do nothing;
  if not found then return null; end if;
  return jsonb_build_object('day',today,'used',(
    select jsonb_agg(answer) from (select answer from questions where difficulty='hard'
      order by id desc limit 300) recent));
end $$;

create function public.save_quiz_batch(batch_day date, items jsonb) returns int
language plpgsql security definer set search_path=pg_catalog,duel as $$
declare
  inserted int;
begin
  perform 1 from quiz_runs where day=batch_day and added is null for update;
  if not found then return 0; end if;
  insert into questions(difficulty,prompt,answer,translations)
  select 'hard',q.ko,q.answer,jsonb_build_object('en',q.en,'ja',q.ja,'zh-CN',q.zh)
    from jsonb_to_recordset(items) q(answer text,ko text,en text,ja text,zh text)
    where q.answer ~ '^[A-Z]{3,8}$' and length(trim(q.ko)) between 4 and 90
      and length(trim(q.en)) between 4 and 140 and length(trim(q.ja)) between 4 and 90
      and length(trim(q.zh)) between 4 and 90
    limit 5 on conflict do nothing;
  get diagnostics inserted = row_count;
  update quiz_runs set added=inserted where day=batch_day;
  return inserted;
end $$;
revoke all on function public.claim_quiz_batch(),public.save_quiz_batch(date,jsonb) from public,anon,authenticated;
grant execute on function public.claim_quiz_batch(),public.save_quiz_batch(date,jsonb) to service_role;
commit;
