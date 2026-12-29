-- Account entitlements and participant-owned usage.
create table public.account_entitlement (
  account_id uuid primary key references public.profiles(id) on delete cascade,
  category text not null default 'solo' check (category in ('solo','dyad')),
  tier text not null default 'free' check (tier in ('free','plus','together')),
  billing text not null default 'none' check (billing in ('none','monthly','yearly')),
  payer text check (payer in ('participant','care_partner')),
  trial_ends_at timestamptz,
  status text not null default 'active' check (status in ('active','trialing','lapsed')),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  updated_at timestamptz not null default now(),
  check ((tier = 'free' and billing = 'none' and payer is null)
      or (tier = 'plus' and category = 'solo' and payer = 'participant'
          and (billing <> 'none' or status in ('trialing', 'lapsed')))
      or (tier = 'together' and category = 'dyad' and billing <> 'none' and payer = 'care_partner'))
);
alter table public.account_entitlement enable row level security;
create policy entitlement_owner_read on public.account_entitlement for select to authenticated
using (account_id in (select id from public.profiles where user_id = auth.uid()));
grant select on public.account_entitlement to authenticated;
grant all on public.account_entitlement to service_role;

insert into public.account_entitlement(account_id, category)
select p.id, case when exists(select 1 from public.profiles cp where cp.household_id = p.household_id
  and cp.role = 'care_partner') then 'dyad' else 'solo' end
from public.profiles p where p.role = 'mci_user' on conflict do nothing;

create function public.initialize_entitlement() returns trigger language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  if new.role = 'mci_user' then
    insert into account_entitlement(account_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
create trigger initialize_entitlement after insert on public.profiles
for each row execute function public.initialize_entitlement();

create table public.account_usage (
  account_id uuid not null references public.account_entitlement(account_id) on delete cascade,
  feature text not null check (feature in ('texts','spoken','photos')),
  period_start date not null,
  used integer not null default 0 check (used >= 0),
  primary key (account_id, feature, period_start)
);
alter table public.account_usage enable row level security;
create policy usage_owner_read on public.account_usage for select to authenticated
using (account_id in (select id from public.profiles where user_id = auth.uid()));
grant select on public.account_usage to authenticated;
grant all on public.account_usage to service_role;

-- Serialize reservations against the entitlement row. Date boundaries use the
-- participant's timezone, and the same rows are displayed on the plan page.
create function public.reserve_account_usage(p_account uuid, p_feature text)
returns date language plpgsql security definer set search_path = public, pg_temp as $$
declare e account_entitlement; tz text; day date; cap integer; n integer;
begin
  select * into e from account_entitlement where account_id = p_account for update;
  if not found then raise exception 'Account not found'; end if;
  select timezone into tz from profiles where id = p_account;
  day := (now() at time zone coalesce(tz, 'UTC'))::date;
  if p_feature = 'photos' then day := date_trunc('month', day)::date; end if;
  if p_feature in ('texts','spoken','photos') then
    if e.tier in ('plus','together') and (e.status = 'active' or (e.status = 'trialing' and e.trial_ends_at > now())) then
      cap := case when p_feature = 'texts' then 3 else null end;
    else
      cap := case p_feature when 'texts' then 2 when 'spoken' then 3 else 5 end;
    end if;
  else raise exception 'Unknown feature'; end if;
  insert into account_usage(account_id, feature, period_start, used) values(p_account,p_feature,day,0)
    on conflict do nothing;
  update account_usage set used = used + 1 where account_id = p_account and feature = p_feature
    and period_start = day and (cap is null or used < cap) returning used into n;
  return case when n is not null then day end;
end $$;
revoke all on function public.reserve_account_usage(uuid,text) from public, anon, authenticated;
grant execute on function public.reserve_account_usage(uuid,text) to service_role;

-- Release only a failed operation's reservation, in its original period.
create function public.release_account_usage(p_account uuid, p_feature text, p_period date)
returns void language sql security definer set search_path = public, pg_temp as $$
  update account_usage set used = used - 1
  where account_id = p_account and feature = p_feature and period_start = p_period and used > 0
$$;
revoke all on function public.release_account_usage(uuid,text,date) from public, anon, authenticated;
grant execute on function public.release_account_usage(uuid,text,date) to service_role;

alter table public.account_entitlement add column trial_started_at timestamptz;
create function public.start_solo_trial(p_account uuid) returns boolean language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  update account_entitlement set tier = 'plus', billing = 'none', payer = 'participant',
    status = 'trialing', trial_started_at = now(), trial_ends_at = now() + interval '30 days', updated_at = now()
  where account_id = p_account and category = 'solo' and tier = 'free' and trial_started_at is null
    and exists (select 1 from profiles p where p.id = p_account and p.role = 'mci_user'
      and p.household_id is not null and not exists (
        select 1 from profiles cp where cp.household_id = p.household_id and cp.role = 'care_partner'
      ));
  return found;
end $$;
revoke all on function public.start_solo_trial(uuid) from public, anon, authenticated;
grant execute on function public.start_solo_trial(uuid) to service_role;
