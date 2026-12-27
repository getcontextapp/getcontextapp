-- Mark attribution.
--
-- A mark is a record of what somebody said. Until now only the participant could
-- make one, so the row did not need to say who. Care-partner marking is now allowed
-- behind a switch (phase-2-brief section 3b), which means a mark must carry its
-- author or "Marked taken at 9:06am" stops being unambiguous.
--
-- Two separate things, kept separate on purpose:
--   profile_id / household's participant  = whose day the mark sits on
--   marked_by                             = who said it
--
-- The switch follows the pattern already set by care_partner_calendar_management:
-- a boolean on the PARTICIPANT's profile row, which the policy checks. Default
-- false, so merging this changes no behaviour until someone turns it on.

-- 1. The permission -----------------------------------------------------------

alter table public.profiles
  add column if not exists care_partner_marking boolean not null default false;

comment on column public.profiles.care_partner_marking is
  'Set on the participant''s own profile. When true, a care partner in the same '
  'household may record marks on the participant''s day. Every such mark is '
  'attributed to them wherever it is shown.';

-- 2. Appointment marks --------------------------------------------------------

alter table public.calendar_event_marks
  add column if not exists marked_by uuid references public.profiles(id) on delete set null;

-- Every existing mark was made by the person whose day it is. Nothing else was
-- possible before this migration.
update public.calendar_event_marks
   set marked_by = profile_id
 where marked_by is null;

alter table public.calendar_event_marks
  alter column marked_by set not null;

create index if not exists calendar_event_marks_marked_by
  on public.calendar_event_marks (marked_by);

-- 3. Task state changes -------------------------------------------------------

alter table public.planned_activities
  add column if not exists status_changed_by uuid references public.profiles(id) on delete set null,
  add column if not exists status_changed_at timestamptz;

-- Backfill to the household's participant, for the same reason as above.
update public.planned_activities pa
   set status_changed_by = p.id,
       status_changed_at = coalesce(pa.confirmed_at, pa.updated_at, pa.created_at)
  from public.profiles p
 where p.household_id = pa.household_id
   and p.role = 'mci_user'
   and pa.status_changed_by is null;

create index if not exists planned_activities_status_changed_by
  on public.planned_activities (status_changed_by);

-- 4. Policies -----------------------------------------------------------------
--
-- Replaces the previous blanket "for all" policy, under which any household
-- member could write any appointment mark with no switch at all.

drop policy if exists "household calendar event marks" on public.calendar_event_marks;

create policy "household reads calendar event marks"
  on public.calendar_event_marks for select
  using (
    household_id in (
      select household_id from public.profiles where user_id = auth.uid()
    )
  );

-- Writes: the participant always; a care partner only while the participant has
-- the switch on. `marked_by` must be the acting profile, so attribution cannot be
-- forged by whoever writes the row.
create policy "participant or permitted care partner marks appointments"
  on public.calendar_event_marks for insert
  with check (
    exists (
      select 1
      from public.profiles actor
      where actor.user_id = auth.uid()
        and actor.household_id = calendar_event_marks.household_id
        and actor.id = calendar_event_marks.marked_by
        and (
          actor.role = 'mci_user'
          or exists (
            select 1 from public.profiles participant
            where participant.household_id = actor.household_id
              and participant.role = 'mci_user'
              and participant.care_partner_marking = true
          )
        )
    )
  );

create policy "participant or permitted care partner changes appointment marks"
  on public.calendar_event_marks for update
  using (
    household_id in (
      select household_id from public.profiles where user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.profiles actor
      where actor.user_id = auth.uid()
        and actor.household_id = calendar_event_marks.household_id
        and actor.id = calendar_event_marks.marked_by
        and (
          actor.role = 'mci_user'
          or exists (
            select 1 from public.profiles participant
            where participant.household_id = actor.household_id
              and participant.role = 'mci_user'
              and participant.care_partner_marking = true
          )
        )
    )
  );

-- A mark is never deleted. It is changed, and the change carries its author.
create policy "nobody deletes marks"
  on public.calendar_event_marks for delete
  using (false);
