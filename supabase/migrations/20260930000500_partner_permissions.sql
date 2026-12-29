-- Partner access remains closed to raw household records until filtered views exist.
create table public.partner_links (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.profiles(id) on delete cascade,
  partner_id uuid not null references public.profiles(id) on delete cascade,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  check (participant_id <> partner_id)
);
create unique index partner_links_active_partner on public.partner_links(partner_id) where ended_at is null;
create table public.partner_permissions (
  link_id uuid not null references public.partner_links(id) on delete cascade,
  permission text not null check (permission in ('day','medicines','edit','remind','mark_task')),
  enabled boolean not null default false,
  primary key(link_id, permission)
);
alter table public.partner_links enable row level security;
alter table public.partner_permissions enable row level security;
create function public.partner_link_actor(p_link uuid) returns text language sql stable security definer
set search_path = public, pg_temp as $$
  select case when p.user_id = auth.uid() then 'participant'
              when c.user_id = auth.uid() then 'partner' end
  from partner_links l join profiles p on p.id = l.participant_id
    join profiles c on c.id = l.partner_id
  where l.id = p_link and l.ended_at is null and p.role = 'mci_user' and c.role = 'care_partner'
$$;
revoke all on function public.partner_link_actor(uuid) from public;
grant execute on function public.partner_link_actor(uuid) to authenticated, service_role;
create policy link_read on public.partner_links for select to authenticated
using (public.partner_link_actor(id) is not null);
create policy permission_read on public.partner_permissions for select to authenticated
using (public.partner_link_actor(link_id) is not null);
create policy permission_update on public.partner_permissions for update to authenticated
using (public.partner_link_actor(link_id) is not null)
with check (public.partner_link_actor(link_id) is not null);
revoke all on public.partner_links, public.partner_permissions from anon, authenticated;
grant select on public.partner_links to authenticated;
grant select, update on public.partner_permissions to authenticated;
grant all on public.partner_links, public.partner_permissions to service_role;
create function public.initialize_partner_permissions() returns trigger language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if not exists(select 1 from profiles where id = new.participant_id and role = 'mci_user')
     or not exists(select 1 from profiles where id = new.partner_id and role = 'care_partner') then
    raise exception 'Invalid partner roles';
  end if;
  insert into partner_permissions(link_id, permission)
    select new.id, unnest(array['day','medicines','edit','remind','mark_task']);
  return new;
end $$;
create trigger initialize_partner_permissions after insert on public.partner_links
for each row execute function public.initialize_partner_permissions();
create function public.guard_partner_permission() returns trigger language plpgsql
set search_path = public, pg_temp as $$
begin
  if new.link_id <> old.link_id or new.permission <> old.permission then
    raise exception 'Permission identity is immutable' using errcode = '42501';
  end if;
  if auth.role() = 'authenticated' and new.enabled and not old.enabled
    and public.partner_link_actor(old.link_id) is distinct from 'participant' then
    raise exception 'Only the participant can enable a permission' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_partner_permission before update on public.partner_permissions
for each row execute function public.guard_partner_permission();

-- Legacy household policies expose complete records. Deny partner access to raw
-- records until permission-filtered projections are available.
create function public.context_participant_session() returns boolean language sql stable security definer
set search_path = public, pg_temp as $$
  select exists(select 1 from profiles where user_id = auth.uid() and role = 'mci_user')
$$;
revoke all on function public.context_participant_session() from public;
grant execute on function public.context_participant_session() to authenticated, service_role;
do $$
declare t text;
begin
  foreach t in array array['planned_activities','timeline_events','calendar_events',
    'calendar_connections','calendar_event_marks','activity_logs','sms_messages',
    'context_cards','reminder_logs','study_outcomes','notification_events','duration_timers'] loop
    execute format('create policy participant_raw_access on public.%I as restrictive for all to authenticated using (public.context_participant_session()) with check (public.context_participant_session())', t);
  end loop;
end $$;
create policy private_reflections on public.reflections as restrictive for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
create function public.protect_profile_identity() returns trigger language plpgsql
set search_path = public, pg_temp as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      if new.user_id <> auth.uid() or new.household_id is not null
        or new.care_partner_calendar_management then
        raise exception 'Protected profile fields' using errcode = '42501';
      end if;
    elsif new.id is distinct from old.id or new.user_id is distinct from old.user_id
      or new.role is distinct from old.role or new.household_id is distinct from old.household_id
      or new.care_partner_calendar_management is distinct from old.care_partner_calendar_management then
      raise exception 'Protected profile fields' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger protect_profile_identity before insert or update on public.profiles
for each row execute function public.protect_profile_identity();
revoke delete on public.profiles from authenticated;
