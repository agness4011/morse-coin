begin;

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category text not null check (category in ('issue','suggestion')),
  message text not null check (char_length(message) between 1 and 1000 and message ~ '[^[:space:]]'),
  page text not null check (page in ('/','/lesson','/practice','/duel','/chat','/coin')),
  reviewed boolean not null default false
);
alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;

-- Keep the submission limit separate from the contents of the inbox.
create table duel.feedback_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_sent timestamptz not null
);
revoke all on duel.feedback_limits from public, anon, authenticated;

create function public.submit_feedback(category text, message text, page text)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'session required'; end if;
  insert into duel.feedback_limits as limits(user_id,last_sent)
    values(auth.uid(),clock_timestamp())
    on conflict(user_id) do update set last_sent=excluded.last_sent
    where limits.last_sent <= excluded.last_sent - interval '30 seconds';
  if not found then return false; end if;

  insert into public.feedback(category,message,page) values($1,btrim($2),$3);
  return true;
end $$;
revoke all on function public.submit_feedback(text,text,text) from public, anon;
grant execute on function public.submit_feedback(text,text,text) to authenticated;

commit;
