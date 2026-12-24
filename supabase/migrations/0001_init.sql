-- Run once in the Supabase SQL editor

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  image_url text,
  image_public_id text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  category_id uuid null references public.categories (id) on delete set null,
  short_description text,
  description text,
  material text,
  dimensions text,
  care text,
  badges text[] not null default '{}',
  is_new boolean not null default false,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  public_id text not null,
  url text not null,
  alt text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text unique,
  label text,
  color text,
  size text,
  price_paise integer null check (price_paise is null or price_paise >= 0),
  mrp_paise integer null check (mrp_paise is null or price_paise is null or mrp_paise > price_paise),
  stock integer not null default 0 check (stock >= 0),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  author text not null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  verified boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  eyebrow text,
  headline_line1 text,
  headline_line2 text,
  text text,
  cta_label text,
  cta_href text,
  desktop_image_url text,
  mobile_image_url text,
  image_alt text,
  focus text default 'center',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Foreign key indexes
create index idx_products_category_id on public.products (category_id);
create index idx_product_images_product_id on public.product_images (product_id);
create index idx_product_variants_product_id on public.product_variants (product_id);
create index idx_reviews_product_id on public.reviews (product_id);

-- updated_at triggers
create trigger set_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger set_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

create trigger set_hero_slides_updated_at
  before update on public.hero_slides
  for each row execute function public.set_updated_at();

-- Enable Row Level Security on every table
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.reviews enable row level security;
alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.hero_slides enable row level security;
alter table public.announcements enable row level security;

-- Public read-only policies (writes use the service role key on the server)
create policy "Public read active categories"
  on public.categories
  for select
  to anon, authenticated
  using (is_active = true);

create policy "Public read published products"
  on public.products
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Public read images for published products"
  on public.product_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_images.product_id
        and p.status = 'published'
    )
  );

create policy "Public read active variants for published products"
  on public.product_variants
  for select
  to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.products p
      where p.id = product_variants.product_id
        and p.status = 'published'
    )
  );

create policy "Public read approved reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (status = 'approved');

-- never store secrets here
create policy "Public read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

create policy "Public read active hero slides"
  on public.hero_slides
  for select
  to anon, authenticated
  using (is_active = true);

create policy "Public read active announcements"
  on public.announcements
  for select
  to anon, authenticated
  using (is_active = true);

-- Intentionally no policies on public.admin_users (service role only)
