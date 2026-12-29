-- One-time web plans may anchor their local schedule to the device timezone
-- where the person confirmed it. Legacy and repeating plans remain wall-clock.
alter table public.planned_activities add column scheduled_timezone text;
