alter table public.planned_activities
  add column if not exists started_at timestamptz;

do $$
begin
  alter table public.planned_activities drop constraint if exists planned_activities_mark_state_check;
exception when undefined_object then null;
end $$;
alter table public.planned_activities
  add constraint planned_activities_mark_state_check
  check (mark_state in ('done', 'attended', 'did_not_attend', 'deferred', 'in_progress'));

do $$
begin
  alter table public.calendar_event_marks drop constraint if exists calendar_event_marks_mark_state_check;
exception when undefined_object then null;
end $$;
alter table public.calendar_event_marks
  add constraint calendar_event_marks_mark_state_check
  check (mark_state in ('attended', 'did_not_attend', 'deferred'));
