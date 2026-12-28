-- Review required before application. All object paths begin with the
-- authenticated owner's user ID. No household or care-partner access.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capture-photos', 'capture-photos', false, 2500000, array['image/jpeg']);

create policy "Owners can upload capture photos"
on storage.objects for insert to authenticated
with check (bucket_id = 'capture-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners can list and delete capture photos"
on storage.objects for select to authenticated
using (bucket_id = 'capture-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and storage.allow_any_operation(array['storage.object.list', 'storage.object.delete_many']));

create policy "Owners can delete capture photos"
on storage.objects for delete to authenticated
using (bucket_id = 'capture-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
