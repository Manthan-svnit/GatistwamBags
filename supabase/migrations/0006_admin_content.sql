-- Run once in the Supabase SQL editor after 0005_admin_product_images.sql

-- Allow signed-in admins (verified via public.is_admin()) to manage storefront
-- content (hero slides, announcements, site settings, and reviews) using their
-- own session and the anon key under RLS.
-- Public read-only policies from 0001_init.sql stay in place so anonymous
-- shoppers only read active hero slides, active announcements, approved
-- reviews, and non-secret site settings.

grant select, insert, update, delete on public.hero_slides to authenticated;
grant select, insert, update, delete on public.announcements to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;

-- hero_slides
create policy "Admins can read all hero slides"
  on public.hero_slides
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert hero slides"
  on public.hero_slides
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update hero slides"
  on public.hero_slides
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete hero slides"
  on public.hero_slides
  for delete
  to authenticated
  using (public.is_admin());

-- announcements
create policy "Admins can read all announcements"
  on public.announcements
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert announcements"
  on public.announcements
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update announcements"
  on public.announcements
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete announcements"
  on public.announcements
  for delete
  to authenticated
  using (public.is_admin());

-- site_settings (public read policy already covers all keys; never store secrets here)
create policy "Admins can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update site settings"
  on public.site_settings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete site settings"
  on public.site_settings
  for delete
  to authenticated
  using (public.is_admin());

-- reviews
create policy "Admins can read all reviews"
  on public.reviews
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert reviews"
  on public.reviews
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update reviews"
  on public.reviews
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete reviews"
  on public.reviews
  for delete
  to authenticated
  using (public.is_admin());
