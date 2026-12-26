-- Notification timing v2: explicit support acceptance, medication packaging,
-- duration timers and queryable delivery attempts.
alter table public.notification_preferences
  add column if not exists support_level text not null default 'standard',
  add column if not exists support_level_accepted_by_person boolean not null default false,
  add column if not exists support_level_accepted_by_care_partner boolean not null default false;

alter table public.notification_preferences
  drop constraint if exists notification_preferences_support_level_check;
alter table public.notification_preferences
  add constraint notification_preferences_support_level_check
  check (support_level in ('light', 'standard', 'high'));

alter table public.planned_activities
  add column if not exists medication_packaging text,
  add column if not exists medication_high_risk boolean not null default false,
  add column if not exists notification_push_history jsonb not null default '[]'::jsonb,
  add column if not exists notification_save_confirmation_consumed boolean not null default false;

alter table public.planned_activities
  drop constraint if exists planned_activities_medication_packaging_check;
alter table public.planned_activities
  add constraint planned_activities_medication_packaging_check
  check (medication_packaging is null or medication_packaging in ('dose_pack', 'pillbox', 'none'));

create table if not exists public.duration_timers (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  started_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0),
  acknowledged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  notification_event_id uuid references public.notification_events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid,
  channel text not null check (channel in ('push', 'sms', 'care_partner')),
  attempted_at timestamptz not null default now(),
  outcome text not null,
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists notification_delivery_attempts_profile_time
  on public.notification_delivery_attempts(profile_id, attempted_at desc);

alter table public.duration_timers enable row level security;
alter table public.notification_delivery_attempts enable row level security;
grant all on public.duration_timers, public.notification_delivery_attempts to service_role;
