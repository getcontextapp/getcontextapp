-- Execute in a disposable Supabase database after applying the migrations.
begin;
insert into auth.users(id,email) values
 ('00000000-0000-4000-8000-000000000101','participant-permission-test@example.invalid'),
 ('00000000-0000-4000-8000-000000000102','partner-permission-test@example.invalid');
insert into public.profiles(id,user_id,role,display_name) values
 ('00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000101','mci_user','Participant'),
 ('00000000-0000-4000-8000-000000000202','00000000-0000-4000-8000-000000000102','care_partner','Partner');
insert into public.partner_links(id,participant_id,partner_id) values
 ('00000000-0000-4000-8000-000000000301','00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000202');
set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000102"}',true);
do $$
begin
  if exists(select 1 from partner_permissions where enabled) then raise exception 'Permissions must start off'; end if;
  begin
    update partner_permissions set enabled = true where permission = 'day';
    raise exception 'Partner grant unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000101"}',true);
update partner_permissions set enabled = true where permission = 'day';
do $$ begin
  if not exists(select 1 from partner_permissions where permission = 'day' and enabled)
    then raise exception 'Participant grant failed'; end if;
end $$;
select set_config('request.jwt.claims','{"role":"authenticated","sub":"00000000-0000-4000-8000-000000000102"}',true);
update partner_permissions set enabled = false where permission = 'day';
do $$ begin
  begin
    update partner_permissions set enabled = true where permission = 'day';
    raise exception 'Partner restoration unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into partner_permissions(link_id,permission,enabled)
      values ('00000000-0000-4000-8000-000000000301','mark_medicine',true);
    raise exception 'Medicine permission unexpectedly inserted';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;
rollback;
