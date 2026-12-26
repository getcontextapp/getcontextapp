-- Forward-only repair for the appointment control contract.
-- Appointment progress is derived from the clock; only tasks can be marked in progress.
delete from public.calendar_event_marks
where mark_state = 'in_progress';

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'calendar_event_marks'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%mark_state%'
  loop
    execute format('alter table public.calendar_event_marks drop constraint if exists %I', constraint_name);
  end loop;
end $$;

alter table public.calendar_event_marks
  add constraint calendar_event_marks_mark_state_check
  check (mark_state in ('attended', 'did_not_attend', 'deferred'));

alter table public.calendar_events
  add column if not exists reminder_offset_minutes integer;

alter table public.calendar_events
  drop constraint if exists calendar_events_reminder_offset_minutes_check;

alter table public.calendar_events
  add constraint calendar_events_reminder_offset_minutes_check
  check (reminder_offset_minutes is null or reminder_offset_minutes in (15, 30, 60, 120, 1440));
