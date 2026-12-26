begin;
alter table public.feedback drop constraint feedback_page_check;
alter table public.feedback add constraint feedback_page_check
  check (page in ('/','/lesson','/practice','/duel','/chat','/coin','/guide','/privacy','/terms','/licenses'));
commit;
