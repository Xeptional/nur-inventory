-- =============================================================================
-- NurInventory Migration 002:
--   • Barcode column (+ unique index) on products
--   • Multiple images array (image_urls) on products (+ backfill from image_url)
--   • Simplified Admin & Staff role policies
-- Safe to run on an existing live Supabase database (non-destructive).
-- =============================================================================

-- 1. Add barcode and image_urls columns to products
alter table public.products
  add column if not exists barcode text;

alter table public.products
  add column if not exists image_urls text[] not null default '{}';

-- Backfill image_urls from existing image_url where image_urls is empty
update public.products
set image_urls = array[image_url]
where (image_urls is null or array_length(image_urls, 1) is null)
  and image_url is not null
  and btrim(image_url) <> '';

-- Unique partial index on barcode (allows multiple NULLs / empty values)
create unique index if not exists idx_products_barcode_unique
  on public.products (barcode)
  where barcode is not null and btrim(barcode) <> '';

create index if not exists idx_products_barcode
  on public.products (barcode);

-- 2. Normalize any legacy 'manager' accounts to 'staff' (or promote manually in dashboard)
update public.profiles
set role = 'staff'
where role::text = 'manager';

-- 3. Tighten RLS policies to Admin / Staff model
-- Categories: Admin write, Admin & Staff read
drop policy if exists "categories_insert" on public.categories;
drop policy if exists "categories_update" on public.categories;
drop policy if exists "categories_delete" on public.categories;
create policy "categories_insert" on public.categories for insert to authenticated
  with check ((select app_private.current_user_role()) = 'admin');
create policy "categories_update" on public.categories for update to authenticated
  using ((select app_private.current_user_role()) = 'admin')
  with check ((select app_private.current_user_role()) = 'admin');
create policy "categories_delete" on public.categories for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Suppliers: Admin write, Admin & Staff read
drop policy if exists "suppliers_insert" on public.suppliers;
drop policy if exists "suppliers_update" on public.suppliers;
drop policy if exists "suppliers_delete" on public.suppliers;
create policy "suppliers_insert" on public.suppliers for insert to authenticated
  with check ((select app_private.current_user_role()) = 'admin');
create policy "suppliers_update" on public.suppliers for update to authenticated
  using ((select app_private.current_user_role()) = 'admin')
  with check ((select app_private.current_user_role()) = 'admin');
create policy "suppliers_delete" on public.suppliers for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Warehouses: Admin write, Admin & Staff read
drop policy if exists "warehouses_insert" on public.warehouses;
drop policy if exists "warehouses_update" on public.warehouses;
drop policy if exists "warehouses_delete" on public.warehouses;
create policy "warehouses_insert" on public.warehouses for insert to authenticated
  with check ((select app_private.current_user_role()) = 'admin');
create policy "warehouses_update" on public.warehouses for update to authenticated
  using ((select app_private.current_user_role()) = 'admin')
  with check ((select app_private.current_user_role()) = 'admin');
create policy "warehouses_delete" on public.warehouses for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Products: Admin creates/deletes; Staff may read & decrement stock via orders
drop policy if exists "products_insert" on public.products;
drop policy if exists "products_update" on public.products;
drop policy if exists "products_delete" on public.products;
create policy "products_insert" on public.products for insert to authenticated
  with check ((select app_private.current_user_role()) = 'admin');
create policy "products_update" on public.products for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'staff'))
  with check ((select app_private.current_user_role()) in ('admin', 'staff'));
create policy "products_delete" on public.products for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Orders: Staff & Admin can create & view; Admin can update/refund/delete
drop policy if exists "orders_update" on public.orders;
create policy "orders_update" on public.orders for update to authenticated
  using ((select app_private.current_user_role()) = 'admin')
  with check ((select app_private.current_user_role()) = 'admin');

-- Shipments: Staff & Admin can view/insert/update statuses; Admin can delete
drop policy if exists "shipments_delete" on public.shipments;
create policy "shipments_delete" on public.shipments for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Product images storage: Admin deletes; authenticated uploads/updates
drop policy if exists "product_images_auth_delete" on storage.objects;
create policy "product_images_auth_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'product-images'
    and (select app_private.current_user_role()) = 'admin'
  );
