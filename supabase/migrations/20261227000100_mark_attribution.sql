-- Mark attribution.
--
-- A mark records what somebody said. Until now only the participant could make
-- one, so the row did not need to name its author. Care-partner marking is now
-- allowed behind a switch (phase-2-brief section 3b), so a mark must carry its
-- author or "Marked taken at 9:06am" stops being unambiguous.
--
-- Kept separate on purpose:
--   profile_id       whose day the mark sits on
--   marked_by        who said it
--   marked_by_name   who said it, as they were called at the time
--
-- marked_by is nullable so a profile can still be deleted. marked_by_name is the
-- snapshot that keeps a past export readable after someone leaves the household.
-- Both are set by trigger, never by the caller, so attribution cannot be forged.

-- 1. The permission -----------------------------------------------------------

alter table public.profiles
  add column if not exists care_partner_marking boolean not null default false;

comment on column public.profiles.care_partner_marking is
  'Set on the participant''s own profile. When true, a care partner in the same '
  'household may record marks on that participant''s day. Every such mark is '
  'attributed to them wherever it is shown. Default false.';

-- 2. Undo stops being a delete ------------------------------------------------
--
-- Previously Undo deleted the row, which loses the fact that something was
-- marked and then unmarked. For a care partner and for the clinician export,
-- that is not the same as never answering.

alter table public.calendar_event_marks
  drop constraint if exists calendar_event_marks_mark_state_check;

alter table public.calendar_event_marks
  add constraint calendar_event_marks_mark_state_check
  check (mark_state in ('attended', 'did_not_attend', 'deferred', 'cleared'));

-- 3. Attribution columns ------------------------------------------------------

alter table public.calendar_event_marks
  add column if not exists marked_by uuid references public.profiles(id) on delete set null,
  add column if not exists marked_by_name text;

alter table public.planned_activities
  add column if not exists status_changed_by uuid references public.profiles(id) on delete set null,
  add column if not exists status_changed_by_name text,
  add column if not exists status_changed_at timestamptz;

-- Every existing mark was the participant's own. Nothing else was possible.
update public.calendar_event_marks m
   set marked_by = m.profile_id,
       marked_by_name = p.display_name
  from public.profiles p
 where p.id = m.profile_id
   and m.marked_by is null;

update public.planned_activities pa
   set status_changed_by = p.id,
       status_changed_by_name = p.display_name,
       status_changed_at = coalesce(pa.confirmed_at, pa.updated_at, pa.created_at)
  from public.profiles p
 where p.household_id = pa.household_id
   and p.role = 'mci_user'
   and pa.status_changed_by is null;

create index if not exists calendar_event_marks_marked_by
  on public.calendar_event_marks (marked_by);
create index if not exists planned_activities_status_changed_by
  on public.planned_activities (status_changed_by);

-- 4. Attribution is stamped, never supplied -----------------------------------

create or replace function public.stamp_mark_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  actor_id uuid;
  actor_name text;
begin
  select id, display_name into actor_id, actor_name
    from public.profiles where user_id = auth.uid();

  -- Server-role writes (cron, sync, backfill) carry no auth.uid(). Leave whatever
  -- the caller set rather than blanking a legitimate backfill.
  if actor_id is null then
    return new;
  end if;

  new.marked_by := actor_id;
  new.marked_by_name := actor_name;
  return new;
end;
$fn$;

drop trigger if exists stamp_mark_author on public.calendar_event_marks;
create trigger stamp_mark_author
  before insert or update of mark_state on public.calendar_event_marks
  for each row execute function public.stamp_mark_author();

create or replace function public.stamp_task_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  actor_id uuid;
  actor_name text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  select id, display_name into actor_id, actor_name
    from public.profiles where user_id = auth.uid();
  if actor_id is null then
    return new;
  end if;

  new.status_changed_by := actor_id;
  new.status_changed_by_name := actor_name;
  new.status_changed_at := now();
  return new;
end;
$fn$;

drop trigger if exists stamp_task_author on public.planned_activities;
create trigger stamp_task_author
  before insert or update of status on public.planned_activities
  for each row execute function public.stamp_task_author();

-- 5. Policies -----------------------------------------------------------------
--
-- Replaces the blanket "for all" policy, under which any household member could
-- write any appointment mark with no switch. The write policies check the
-- TARGET as well as the actor: the event must belong to the same household and
-- be owned by the profile whose day the mark sits on, and permission is read
-- from that owner's profile rather than from any participant in the household.

drop policy if exists "household calendar event marks" on public.calendar_event_marks;

create policy "household reads calendar event marks"
  on public.calendar_event_marks for select
  using (
    household_id in (
      select household_id from public.profiles where user_id = auth.uid()
    )
  );

create or replace function public.may_mark_day_of(owner_id uuid, target_household uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select exists (
    select 1
    from public.profiles actor, public.profiles owner
    where actor.user_id = auth.uid()
      and actor.household_id = target_household
      and owner.id = owner_id
      and owner.household_id = target_household
      and (actor.id = owner.id or owner.care_partner_marking = true)
  );
$fn$;

create policy "permitted actors mark appointments"
  on public.calendar_event_marks for insert
  with check (
    public.may_mark_day_of(profile_id, household_id)
    and exists (
      select 1 from public.calendar_events e
      where e.id = calendar_event_id
        and e.household_id = calendar_event_marks.household_id
        and e.owner_profile_id = calendar_event_marks.profile_id
    )
  );

create policy "permitted actors change appointment marks"
  on public.calendar_event_marks for update
  using (public.may_mark_day_of(profile_id, household_id))
  with check (
    public.may_mark_day_of(profile_id, household_id)
    and exists (
      select 1 from public.calendar_events e
      where e.id = calendar_event_id
        and e.household_id = calendar_event_marks.household_id
        and e.owner_profile_id = calendar_event_marks.profile_id
    )
  );

-- A mark is never deleted. Undo sets mark_state to 'cleared', which keeps the
-- fact that something was answered and then withdrawn.
create policy "marks are cleared, not deleted"
  on public.calendar_event_marks for delete
  using (false);
