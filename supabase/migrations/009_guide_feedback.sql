-- Run after 006_feedback.sql.
alter table public.feedback
  drop constraint feedback_page_check,
  add constraint feedback_page_check check (page in ('/','/lesson','/practice','/duel','/chat','/coin','/guide'));
