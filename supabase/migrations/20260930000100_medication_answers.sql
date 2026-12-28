-- Owner-only medication responses. The route verifies ownership against the
-- scheduled occurrence before calling the service-role writer.
create table public.medication_answers (
  activity_id uuid primary key references public.planned_activities(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  answer text not null check (answer in ('taken', 'unsure', 'not_taken', 'not_needed')),
  answered_at timestamptz not null default now()
);
alter table public.medication_answers enable row level security;
revoke all on public.medication_answers from anon, authenticated;
grant select, insert on public.medication_answers to service_role;
create index medication_answers_owner on public.medication_answers(owner_user_id);
