-- Private AVANTY assets. Every object is scoped to the authenticated user's UUID folder.
alter table storage.objects enable row level security;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avanty-private',
  'avanty-private',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avanty_private_select_own" on storage.objects;
create policy "avanty_private_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avanty-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avanty_private_insert_own" on storage.objects;
create policy "avanty_private_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avanty-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avanty_private_update_own" on storage.objects;
create policy "avanty_private_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avanty-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avanty-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avanty_private_delete_own" on storage.objects;
create policy "avanty_private_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avanty-private'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
