-- Run once in the Supabase SQL editor after 0002_admin_auth.sql

-- Allow signed-in admins (verified via public.is_admin()) to manage categories
-- using their own session and the anon key under RLS.
grant select, insert, update, delete on public.categories to authenticated;
grant select on public.products to authenticated;

create policy "Admins can read all categories"
  on public.categories
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update categories"
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete categories"
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- Read-only admin access on products so deleting a category counts draft/archived products too.
create policy "Admins can read all products"
  on public.products
  for select
  to authenticated
  using (public.is_admin());
