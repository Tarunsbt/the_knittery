-- Run this in Supabase > SQL Editor.
-- All submitted reviews are publicly visible immediately. No approval step.
-- Keep your service_role key private. Never add it to website JavaScript.

create table if not exists public.customer_reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 60),
  product_name text not null check (char_length(product_name) between 1 and 100),
  rating integer not null check (rating between 1 and 5),
  review_text text not null check (char_length(review_text) between 5 and 240),
  photo_url text,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.customer_reviews enable row level security;

-- Remove earlier approval-only policy if you ran a previous version.
drop policy if exists "Anyone can read approved reviews" on public.customer_reviews;
drop policy if exists "Anyone can read all reviews" on public.customer_reviews;
create policy "Anyone can read all reviews"
on public.customer_reviews for select
to anon, authenticated
using (true);

-- Visitors can submit reviews. The table constraints validate field lengths and rating.
drop policy if exists "Anyone can submit reviews" on public.customer_reviews;
create policy "Anyone can submit reviews"
on public.customer_reviews for insert
to anon, authenticated
with check (
  char_length(customer_name) between 1 and 60
  and char_length(product_name) between 1 and 100
  and rating between 1 and 5
  and char_length(review_text) between 5 and 240
);

-- Public bucket for optional customer product photos (max 5 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Visitors can upload product photos" on storage.objects;
create policy "Visitors can upload product photos"
on storage.objects for insert
to anon, authenticated
with check (
  bucket_id = 'product-photos'
  and (storage.extension(name) in ('jpg','jpeg','png','webp'))
);

-- To remove a test/spam review:
-- Supabase > Table Editor > customer_reviews > select the row > Delete.
-- Do not add a public delete policy; only the project owner should delete rows.
