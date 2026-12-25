-- Run once in the Supabase SQL editor after 0004_admin_products.sql

-- Admin-only write access on public.product_images
-- (Note: "Admins can read all product images" already exists from 0004_admin_products.sql.)
grant insert, update, delete on public.product_images to authenticated;

create policy "Admins can insert product images"
  on public.product_images
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update product images"
  on public.product_images
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete product images"
  on public.product_images
  for delete
  to authenticated
  using (public.is_admin());

-- Atomic RPC to reorder all images belonging to a product in a single transaction.
-- Runs as security invoker so RLS policies still apply, and also enforces public.is_admin().
create or replace function public.reorder_product_images(
  p_product_id uuid,
  p_image_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_expected_count integer;
  v_distinct_count integer;
  v_matched_count integer;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select count(*)
  into v_expected_count
  from public.product_images
  where product_id = p_product_id;

  select count(distinct id)
  into v_distinct_count
  from unnest(coalesce(p_image_ids, '{}')) as id;

  if v_distinct_count <> coalesce(array_length(p_image_ids, 1), 0) then
    raise exception 'Duplicate image ids provided' using errcode = '22023';
  end if;

  if v_distinct_count <> v_expected_count then
    raise exception 'Image list must include every image for this product' using errcode = '22023';
  end if;

  select count(*)
  into v_matched_count
  from public.product_images
  where product_id = p_product_id
    and id = any(p_image_ids);

  if v_matched_count <> v_expected_count then
    raise exception 'One or more images do not belong to this product' using errcode = '22023';
  end if;

  update public.product_images as img
  set sort_order = ordered.idx - 1
  from unnest(p_image_ids) with ordinality as ordered(id, idx)
  where img.product_id = p_product_id
    and img.id = ordered.id;
end;
$$;

revoke all on function public.reorder_product_images(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_product_images(uuid, uuid[]) to authenticated;
