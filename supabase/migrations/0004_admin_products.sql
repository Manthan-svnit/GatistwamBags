-- Run once in the Supabase SQL editor after 0003_admin_categories.sql

-- Admin-only RLS policies for products, product_variants, and read-only product_images
-- (Note: "Admins can read all products" already exists from 0003_admin_categories.sql.)
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.product_variants to authenticated;
grant select on public.product_images to authenticated;

create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

create policy "Admins can read all product variants"
  on public.product_variants
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert product variants"
  on public.product_variants
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update product variants"
  on public.product_variants
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete product variants"
  on public.product_variants
  for delete
  to authenticated
  using (public.is_admin());

create policy "Admins can read all product images"
  on public.product_images
  for select
  to authenticated
  using (public.is_admin());

-- Atomic RPC to save a product and all its variants in a single transaction.
-- Runs as security invoker so RLS policies still apply, and also enforces public.is_admin().
-- Never modifies public.product_images.
create or replace function public.save_product_with_variants(
  p_product jsonb,
  p_variants jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_product_id uuid;
  v_input_id text;
  v_name text;
  v_slug text;
  v_category_id uuid;
  v_status text;
  v_badges text[];
  v_variant jsonb;
  v_variant_id text;
  v_sku text;
  v_price_paise integer;
  v_mrp_paise integer;
  v_stock integer;
  v_sort_order integer;
  v_is_active boolean;
  v_active_priced_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  v_input_id := nullif(btrim(coalesce(p_product->>'id', '')), '');
  v_name := btrim(coalesce(p_product->>'name', ''));
  v_slug := btrim(coalesce(p_product->>'slug', ''));
  v_status := coalesce(nullif(btrim(coalesce(p_product->>'status', '')), ''), 'draft');

  if nullif(btrim(coalesce(p_product->>'category_id', '')), '') is not null then
    v_category_id := (p_product->>'category_id')::uuid;
  else
    v_category_id := null;
  end if;

  if jsonb_typeof(p_product->'badges') = 'array' then
    select coalesce(array_agg(elem), '{}')
    into v_badges
    from jsonb_array_elements_text(p_product->'badges') as elem;
  else
    v_badges := '{}';
  end if;

  if v_name = '' then
    raise exception 'Product name is required' using errcode = '22023';
  end if;

  if v_slug = '' or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Product slug must be lowercase kebab-case' using errcode = '22023';
  end if;

  if v_status not in ('draft', 'published', 'archived') then
    raise exception 'Invalid product status' using errcode = '22023';
  end if;

  if v_input_id is not null then
    v_product_id := v_input_id::uuid;
    update public.products
    set
      slug = v_slug,
      name = v_name,
      category_id = v_category_id,
      short_description = nullif(btrim(coalesce(p_product->>'short_description', '')), ''),
      description = nullif(btrim(coalesce(p_product->>'description', '')), ''),
      material = nullif(btrim(coalesce(p_product->>'material', '')), ''),
      dimensions = nullif(btrim(coalesce(p_product->>'dimensions', '')), ''),
      care = nullif(btrim(coalesce(p_product->>'care', '')), ''),
      badges = v_badges,
      is_new = coalesce((p_product->>'is_new')::boolean, false),
      is_featured = coalesce((p_product->>'is_featured')::boolean, false),
      is_best_seller = coalesce((p_product->>'is_best_seller')::boolean, false),
      status = v_status
    where id = v_product_id;

    if not found then
      raise exception 'Product not found' using errcode = 'P0002';
    end if;
  else
    insert into public.products (
      slug,
      name,
      category_id,
      short_description,
      description,
      material,
      dimensions,
      care,
      badges,
      is_new,
      is_featured,
      is_best_seller,
      status
    )
    values (
      v_slug,
      v_name,
      v_category_id,
      nullif(btrim(coalesce(p_product->>'short_description', '')), ''),
      nullif(btrim(coalesce(p_product->>'description', '')), ''),
      nullif(btrim(coalesce(p_product->>'material', '')), ''),
      nullif(btrim(coalesce(p_product->>'dimensions', '')), ''),
      nullif(btrim(coalesce(p_product->>'care', '')), ''),
      v_badges,
      coalesce((p_product->>'is_new')::boolean, false),
      coalesce((p_product->>'is_featured')::boolean, false),
      coalesce((p_product->>'is_best_seller')::boolean, false),
      v_status
    )
    returning id into v_product_id;
  end if;

  if jsonb_typeof(p_variants) = 'array' then
    for v_variant in select value from jsonb_array_elements(p_variants)
    loop
      v_variant_id := nullif(btrim(coalesce(v_variant->>'id', '')), '');
      v_sku := nullif(btrim(coalesce(v_variant->>'sku', '')), '');
      v_price_paise := case
        when v_variant->>'price_paise' is null or btrim(v_variant->>'price_paise') = '' then null
        else (v_variant->>'price_paise')::integer
      end;
      v_mrp_paise := case
        when v_variant->>'mrp_paise' is null or btrim(v_variant->>'mrp_paise') = '' then null
        else (v_variant->>'mrp_paise')::integer
      end;
      v_stock := coalesce(nullif(btrim(coalesce(v_variant->>'stock', '')), '')::integer, 0);
      v_sort_order := coalesce(nullif(btrim(coalesce(v_variant->>'sort_order', '')), '')::integer, 0);
      v_is_active := coalesce((v_variant->>'is_active')::boolean, true);

      if v_stock < 0 then
        raise exception 'Stock cannot be negative' using errcode = '22023';
      end if;

      if v_mrp_paise is not null and v_price_paise is not null and v_mrp_paise <= v_price_paise then
        raise exception 'MRP must be greater than selling price' using errcode = '22023';
      end if;

      if v_variant_id is not null then
        update public.product_variants
        set
          sku = v_sku,
          label = nullif(btrim(coalesce(v_variant->>'label', '')), ''),
          color = nullif(btrim(coalesce(v_variant->>'color', '')), ''),
          size = nullif(btrim(coalesce(v_variant->>'size', '')), ''),
          price_paise = v_price_paise,
          mrp_paise = v_mrp_paise,
          stock = v_stock,
          sort_order = v_sort_order,
          is_active = v_is_active
        where id = v_variant_id::uuid
          and product_id = v_product_id;

        if not found then
          raise exception 'Variant not found for this product' using errcode = 'P0002';
        end if;
      else
        insert into public.product_variants (
          product_id,
          sku,
          label,
          color,
          size,
          price_paise,
          mrp_paise,
          stock,
          sort_order,
          is_active
        )
        values (
          v_product_id,
          v_sku,
          nullif(btrim(coalesce(v_variant->>'label', '')), ''),
          nullif(btrim(coalesce(v_variant->>'color', '')), ''),
          nullif(btrim(coalesce(v_variant->>'size', '')), ''),
          v_price_paise,
          v_mrp_paise,
          v_stock,
          v_sort_order,
          v_is_active
        );
      end if;
    end loop;
  end if;

  if v_status = 'published' then
    if v_category_id is null then
      raise exception 'Category is required before publishing' using errcode = '22023';
    end if;

    select count(*)
    into v_active_priced_count
    from public.product_variants
    where product_id = v_product_id
      and is_active = true
      and price_paise is not null
      and price_paise > 0;

    if v_active_priced_count = 0 then
      raise exception 'At least one active variant with a price is required before publishing'
        using errcode = '22023';
    end if;
  end if;

  return v_product_id;
end;
$$;

revoke all on function public.save_product_with_variants(jsonb, jsonb) from public, anon;
grant execute on function public.save_product_with_variants(jsonb, jsonb) to authenticated;
