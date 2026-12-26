-- In-progress is a Context-side mark for both tasks and mirrored appointments.
alter table public.planned_activities
  drop constraint if exists planned_activities_mark_state_check;
alter table public.planned_activities
  add constraint planned_activities_mark_state_check
  check (mark_state in ('done', 'attended', 'deferred', 'in_progress'));

alter table public.calendar_event_marks
  drop constraint if exists calendar_event_marks_mark_state_check;
alter table public.calendar_event_marks
  add constraint calendar_event_marks_mark_state_check
  check (mark_state in ('attended', 'deferred', 'in_progress'));
