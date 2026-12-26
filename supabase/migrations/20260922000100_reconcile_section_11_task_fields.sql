-- Reconcile the task fields required by build-spec section 11.
-- This migration is intentionally idempotent because the repository previously
-- contained two local migrations with the same 20260919000100 version.
alter table public.planned_activities
  add column if not exists provider text,
  add column if not exists external_event_id uuid references public.calendar_events(id) on delete set null,
  add column if not exists sync_direction text not null default 'read'
    check (sync_direction in ('read', 'read_write')),
  add column if not exists link_decision text
    check (link_decision in ('linked', 'separate')),
  add column if not exists mark_state text
    check (mark_state in ('done', 'attended', 'deferred')),
  add column if not exists marked_at timestamptz,
  add column if not exists reminder_owner text;

alter table public.planned_activities
  drop constraint if exists planned_activities_provider_check,
  drop constraint if exists planned_activities_reminder_owner_check;

alter table public.planned_activities
  add constraint planned_activities_provider_check
    check (provider is null or provider in ('google', 'microsoft', 'apple')),
  add constraint planned_activities_reminder_owner_check
    check (reminder_owner in ('context', 'external'));

update public.planned_activities
set reminder_owner = case
  when external_event_id is null then 'context'
  else 'external'
end
where reminder_owner is null;

alter table public.planned_activities
  alter column reminder_owner set default 'context',
  alter column reminder_owner set not null;

-- Seed the future source of truth from the legacy completion fields. The
-- application cutover will make status derived from mark_state; until that code
-- ships, this migration does not install two-way synchronization.
update public.planned_activities
set mark_state = case
  when status = 'confirmed' then 'done'
  when status = 'not_now' then 'deferred'
  else mark_state
end,
marked_at = case
  when status = 'confirmed' then coalesce(marked_at, confirmed_at, updated_at, created_at)
  else marked_at
end
where mark_state is null
  and status in ('confirmed', 'not_now');

create index if not exists planned_activities_external_event
  on public.planned_activities (external_event_id);
