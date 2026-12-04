insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Product photos are public" on storage.objects for select using (bucket_id = 'product-photos');
create policy "Owners upload product photos" on storage.objects for insert to authenticated with check (bucket_id = 'product-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Owners remove product photos" on storage.objects for delete to authenticated using (bucket_id = 'product-photos' and (storage.foldername(name))[1] = auth.uid()::text);
