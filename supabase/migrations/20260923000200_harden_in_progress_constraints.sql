-- Replace any historical mark_state checks, including auto-named inline checks,
-- with the constraint that permits the Today in-progress state.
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
      and rel.relname = 'planned_activities'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%mark_state%'
  loop
    execute format('alter table public.planned_activities drop constraint if exists %I', constraint_name);
  end loop;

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

alter table public.planned_activities
  add constraint planned_activities_mark_state_check
  check (mark_state in ('done', 'attended', 'deferred', 'in_progress'));

alter table public.calendar_event_marks
  add constraint calendar_event_marks_mark_state_check
  check (mark_state in ('attended', 'deferred', 'in_progress'));
