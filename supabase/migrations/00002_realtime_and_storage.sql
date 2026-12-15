-- ============================================================
-- NearStock Realtime & Storage Configuration
-- ============================================================

-- ============================================================
-- REALTIME
-- ============================================================

alter publication supabase_realtime add table public.product_requests;
alter publication supabase_realtime add table public.request_recipients;
alter publication supabase_realtime add table public.seller_responses;
alter publication supabase_realtime add table public.notifications;

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================

insert into storage.buckets (id, name, public) values
  ('request-images', 'request-images', true),
  ('seller-logos', 'seller-logos', true),
  ('store-images', 'store-images', true),
  ('verification-docs', 'verification-docs', false)
on conflict (id) do nothing;

-- Storage policies: request images (public read, auth write)
create policy "request_images_read" on storage.objects
  for select using (bucket_id = 'request-images');

create policy "request_images_insert" on storage.objects
  for insert with check (
    bucket_id = 'request-images' and auth.role() = 'authenticated'
  );

create policy "request_images_update" on storage.objects
  for update using (
    bucket_id = 'request-images' and auth.role() = 'authenticated'
  );

create policy "request_images_delete" on storage.objects
  for delete using (
    bucket_id = 'request-images' and auth.role() = 'authenticated'
  );

-- Seller logos
create policy "seller_logos_read" on storage.objects
  for select using (bucket_id = 'seller-logos');

create policy "seller_logos_write" on storage.objects
  for insert with check (
    bucket_id = 'seller-logos' and auth.role() = 'authenticated'
  );

create policy "seller_logos_update" on storage.objects
  for update using (
    bucket_id = 'seller-logos' and auth.role() = 'authenticated'
  );

create policy "seller_logos_delete" on storage.objects
  for delete using (
    bucket_id = 'seller-logos' and auth.role() = 'authenticated'
  );

-- Store images
create policy "store_images_read" on storage.objects
  for select using (bucket_id = 'store-images');

create policy "store_images_write" on storage.objects
  for insert with check (
    bucket_id = 'store-images' and auth.role() = 'authenticated'
  );

create policy "store_images_update" on storage.objects
  for update using (
    bucket_id = 'store-images' and auth.role() = 'authenticated'
  );

create policy "store_images_delete" on storage.objects
  for delete using (
    bucket_id = 'store-images' and auth.role() = 'authenticated'
  );

-- Verification docs: only owner and admins
create policy "verification_docs_select" on storage.objects
  for select using (
    bucket_id = 'verification-docs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_role('admin')
    )
  );

create policy "verification_docs_insert" on storage.objects
  for insert with check (
    bucket_id = 'verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- pg_cron: expire stale requests every minute
-- ============================================================

create extension if not exists pg_cron;

select cron.schedule(
  'expire-stale-requests',
  '* * * * *',
  $$select public.expire_stale_requests();$$
);