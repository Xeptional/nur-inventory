-- =============================================================================
-- NurInventory Database Schema (Supabase / PostgreSQL)
-- Default currency: NGN (Nigerian Naira, ₦)
-- Product variations intentionally deferred to Phase 2.
-- =============================================================================

-- 1. Private helper schema (not exposed via Supabase Data API)
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;

-- 2. Enums
do $$ begin
  create type public.user_role as enum ('admin', 'staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sales_channel as enum ('onsite', 'online', 'both');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_channel as enum ('onsite', 'online');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_status as enum ('active', 'draft', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('cash', 'card', 'bank_transfer', 'online_payment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('paid', 'unpaid', 'partial', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum ('pending', 'processing', 'ready_to_ship', 'completed', 'cancelled', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.shipment_status as enum (
    'pending_packing',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'returned'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.stock_movement_type as enum (
    'purchase',
    'restock',
    'sale_onsite',
    'sale_online',
    'return',
    'adjustment',
    'damage'
  );
exception when duplicate_object then null; end $$;

-- 3. Core Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role public.user_role not null default 'staff',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'NurInventory Store',
  store_email text not null default 'hello@nurinventory.ng',
  store_phone text not null default '+234 803 000 0000',
  store_address text not null default '14 Admiralty Way, Lekki Phase 1, Lagos',
  currency text not null default 'NGN',
  currency_symbol text not null default '₦',
  tax_rate numeric(5,2) not null default 7.50,
  low_stock_notifications boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  contact_person text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  lead_time_days int not null default 5,
  created_at timestamptz not null default now()
);

create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  location text not null default '',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  barcode text,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  warehouse_id uuid references public.warehouses(id) on delete set null,
  description text not null default '',
  image_url text,
  image_urls text[] not null default '{}',
  qty_bought int not null default 0 check (qty_bought >= 0),
  current_stock int not null default 0 check (current_stock >= 0),
  wholesale_price numeric(14,2) not null default 0 check (wholesale_price >= 0),
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  reorder_level int not null default 5 check (reorder_level >= 0),
  channel public.sales_channel not null default 'both',
  status public.product_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text default '',
  phone text default '',
  address text default '',
  city text default '',
  state text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  channel public.order_channel not null default 'onsite',
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null default 'Walk-in Customer',
  customer_phone text default '',
  subtotal numeric(14,2) not null default 0,
  discount numeric(14,2) not null default 0,
  tax numeric(14,2) not null default 0,
  shipping_fee numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  payment_method public.payment_method not null default 'cash',
  payment_status public.payment_status not null default 'paid',
  status public.order_status not null default 'completed',
  notes text default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_sku text not null,
  quantity int not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  wholesale_price numeric(14,2) not null default 0 check (wholesale_price >= 0)
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  shipment_code text not null unique,
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_name text not null,
  customer_phone text default '',
  address text not null,
  city text not null default '',
  state text not null default 'Lagos',
  carrier text not null default 'GIG Logistics',
  tracking_number text default '',
  shipping_cost numeric(14,2) not null default 0 check (shipping_cost >= 0),
  status public.shipment_status not null default 'pending_packing',
  notes text default '',
  shipped_at timestamptz,
  estimated_delivery date,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  movement_type public.stock_movement_type not null,
  quantity_change int not null,
  previous_qty int not null,
  new_qty int not null,
  reference_type text default '',
  reference_id text default '',
  notes text default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null default 'System',
  action text not null,
  entity_type text not null,
  entity_id text default '',
  details text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('low_stock', 'out_of_stock', 'new_order', 'shipment')),
  title text not null,
  message text not null,
  is_read boolean not null default false,
  entity_id text default '',
  created_at timestamptz not null default now()
);

-- 4. Indexes
create unique index if not exists idx_products_barcode_unique on public.products(barcode) where barcode is not null and btrim(barcode) <> '';
create index if not exists idx_products_barcode on public.products(barcode);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_supplier on public.products(supplier_id);
create index if not exists idx_products_warehouse on public.products(warehouse_id);
create index if not exists idx_products_stock on public.products(current_stock);
create index if not exists idx_products_status on public.products(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_channel on public.orders(channel);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);
create index if not exists idx_shipments_order on public.shipments(order_id);
create index if not exists idx_shipments_status on public.shipments(status);
create index if not exists idx_stock_movements_product on public.stock_movements(product_id);
create index if not exists idx_stock_movements_created_at on public.stock_movements(created_at desc);
create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);

-- 5. Helper Functions & Triggers
create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function app_private.set_updated_at();

drop trigger if exists trg_settings_updated_at on public.store_settings;
create trigger trg_settings_updated_at before update on public.store_settings
  for each row execute function app_private.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products
  for each row execute function app_private.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders
  for each row execute function app_private.set_updated_at();

drop trigger if exists trg_shipments_updated_at on public.shipments;
create trigger trg_shipments_updated_at before update on public.shipments
  for each row execute function app_private.set_updated_at();

-- Role lookup inside private schema (avoids RLS recursion on public.profiles)
create or replace function app_private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

revoke execute on function app_private.current_user_role() from public, anon;
grant execute on function app_private.current_user_role() to authenticated;

-- Auto-create profile on signup (first user becomes admin, others staff)
create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role public.user_role := 'staff';
begin
  if not exists (select 1 from public.profiles) then
    assigned_role := 'admin';
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    assigned_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- 6. Enable RLS on all public tables
alter table public.profiles enable row level security;
alter table public.store_settings enable row level security;
alter table public.categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.warehouses enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.shipments enable row level security;
alter table public.stock_movements enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;

-- 7. Explicit Grants for authenticated role (defense in depth with Data API)
grant select, insert, update, delete on
  public.profiles,
  public.store_settings,
  public.categories,
  public.suppliers,
  public.warehouses,
  public.products,
  public.customers,
  public.orders,
  public.order_items,
  public.shipments,
  public.stock_movements,
  public.activity_logs,
  public.notifications
to authenticated;

-- 8. Row Level Security Policies (no auth.role(), explicit TO authenticated, USING + WITH CHECK)

-- Profiles: team can read profiles; users can edit their own display fields (not escalate role); admins manage all
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select app_private.current_user_role())
  );

create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using ((select app_private.current_user_role()) = 'admin')
  with check ((select app_private.current_user_role()) = 'admin');

-- Store settings: authenticated read, admin update
create policy "settings_select_authenticated" on public.store_settings
  for select to authenticated using (true);

create policy "settings_update_admin" on public.store_settings
  for update to authenticated
  using ((select app_private.current_user_role()) = 'admin')
  with check ((select app_private.current_user_role()) = 'admin');

-- Categories, Suppliers, Warehouses: authenticated read, admin/manager write
create policy "categories_select" on public.categories for select to authenticated using (true);
create policy "categories_insert" on public.categories for insert to authenticated
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "categories_update" on public.categories for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'))
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "categories_delete" on public.categories for delete to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'));

create policy "suppliers_select" on public.suppliers for select to authenticated using (true);
create policy "suppliers_insert" on public.suppliers for insert to authenticated
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "suppliers_update" on public.suppliers for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'))
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "suppliers_delete" on public.suppliers for delete to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'));

create policy "warehouses_select" on public.warehouses for select to authenticated using (true);
create policy "warehouses_insert" on public.warehouses for insert to authenticated
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "warehouses_update" on public.warehouses for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'))
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "warehouses_delete" on public.warehouses for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Products: all authenticated read; admin/manager create & delete; staff can deduct stock only via orders/UI if allowed
create policy "products_select" on public.products for select to authenticated using (true);
create policy "products_insert" on public.products for insert to authenticated
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "products_update" on public.products for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager', 'staff'))
  with check ((select app_private.current_user_role()) in ('admin', 'manager', 'staff'));
create policy "products_delete" on public.products for delete to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'));

-- Customers: authenticated read/insert/update, admin/manager delete
create policy "customers_select" on public.customers for select to authenticated using (true);
create policy "customers_insert" on public.customers for insert to authenticated with check (true);
create policy "customers_update" on public.customers for update to authenticated
  using (true) with check (true);
create policy "customers_delete" on public.customers for delete to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'));

-- Orders & Order Items: all authenticated staff can create/view/update; admin/manager can delete
create policy "orders_select" on public.orders for select to authenticated using (true);
create policy "orders_insert" on public.orders for insert to authenticated
  with check (created_by is null or created_by = (select auth.uid()));
create policy "orders_update" on public.orders for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager', 'staff'))
  with check ((select app_private.current_user_role()) in ('admin', 'manager', 'staff'));
create policy "orders_delete" on public.orders for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

create policy "order_items_select" on public.order_items for select to authenticated using (true);
create policy "order_items_insert" on public.order_items for insert to authenticated with check (true);
create policy "order_items_update" on public.order_items for update to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'))
  with check ((select app_private.current_user_role()) in ('admin', 'manager'));
create policy "order_items_delete" on public.order_items for delete to authenticated
  using ((select app_private.current_user_role()) = 'admin');

-- Shipments: authenticated read/insert/update; admin/manager delete
create policy "shipments_select" on public.shipments for select to authenticated using (true);
create policy "shipments_insert" on public.shipments for insert to authenticated with check (true);
create policy "shipments_update" on public.shipments for update to authenticated
  using (true) with check (true);
create policy "shipments_delete" on public.shipments for delete to authenticated
  using ((select app_private.current_user_role()) in ('admin', 'manager'));

-- Stock Movements, Activity Logs, Notifications
create policy "stock_movements_select" on public.stock_movements for select to authenticated using (true);
create policy "stock_movements_insert" on public.stock_movements for insert to authenticated with check (true);

create policy "activity_logs_select" on public.activity_logs for select to authenticated using (true);
create policy "activity_logs_insert" on public.activity_logs for insert to authenticated with check (true);

create policy "notifications_select" on public.notifications for select to authenticated using (true);
create policy "notifications_insert" on public.notifications for insert to authenticated with check (true);
create policy "notifications_update" on public.notifications for update to authenticated
  using (true) with check (true);

-- 9. Storage Bucket for Product Images (upsert requires SELECT + INSERT + UPDATE)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "product_images_auth_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images');

create policy "product_images_auth_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

create policy "product_images_auth_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'product-images'
    and (select app_private.current_user_role()) in ('admin', 'manager')
  );

-- 10. Atomic RPC: Create Order + Deduct Stock + Optional Shipment
create or replace function public.create_order_atomic(
  p_channel public.order_channel,
  p_customer_name text,
  p_customer_phone text,
  p_payment_method public.payment_method,
  p_payment_status public.payment_status,
  p_discount numeric,
  p_tax numeric,
  p_shipping_fee numeric,
  p_notes text,
  p_items jsonb,
  p_shipping jsonb default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_product record;
  v_qty int;
  v_subtotal numeric(14,2) := 0;
  v_total numeric(14,2) := 0;
  v_order_status public.order_status;
  v_new_stock int;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  -- First pass: validate stock & compute subtotal
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::int;
    if v_qty <= 0 then
      raise exception 'Quantity must be greater than zero';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
    for update;

    if not found then
      raise exception 'Product not found: %', v_item ->> 'product_id';
    end if;

    if v_product.current_stock < v_qty then
      raise exception 'Insufficient stock for % (available: %, requested: %)',
        v_product.name, v_product.current_stock, v_qty;
    end if;

    v_subtotal := v_subtotal + (v_product.unit_price * v_qty);
  end loop;

  v_total := greatest(0, v_subtotal - coalesce(p_discount, 0) + coalesce(p_tax, 0) + coalesce(p_shipping_fee, 0));
  v_order_number := 'ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  v_order_status := case when p_channel = 'online' then 'pending' else 'completed' end;

  insert into public.orders (
    order_number, channel, customer_name, customer_phone,
    subtotal, discount, tax, shipping_fee, total,
    payment_method, payment_status, status, notes, created_by
  )
  values (
    v_order_number, p_channel, coalesce(nullif(p_customer_name, ''), 'Walk-in Customer'),
    coalesce(p_customer_phone, ''), v_subtotal, coalesce(p_discount, 0),
    coalesce(p_tax, 0), coalesce(p_shipping_fee, 0), v_total,
    p_payment_method, p_payment_status, v_order_status, coalesce(p_notes, ''),
    (select auth.uid())
  )
  returning id into v_order_id;

  -- Second pass: insert line items, deduct stock, log movement
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::int;
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid;
    v_new_stock := v_product.current_stock - v_qty;

    insert into public.order_items (
      order_id, product_id, product_name, product_sku, quantity, unit_price, wholesale_price
    )
    values (
      v_order_id, v_product.id, v_product.name, v_product.sku,
      v_qty, v_product.unit_price, v_product.wholesale_price
    );

    update public.products
    set current_stock = v_new_stock
    where id = v_product.id;

    insert into public.stock_movements (
      product_id, movement_type, quantity_change, previous_qty, new_qty,
      reference_type, reference_id, notes, created_by
    )
    values (
      v_product.id,
      case when p_channel = 'online' then 'sale_online'::public.stock_movement_type else 'sale_onsite'::public.stock_movement_type end,
      -v_qty, v_product.current_stock, v_new_stock,
      'order', v_order_number, 'Sold via ' || p_channel::text || ' order', (select auth.uid())
    );

    if v_new_stock = 0 then
      insert into public.notifications (type, title, message, entity_id)
      values ('out_of_stock', 'Out of stock: ' || v_product.name, v_product.sku || ' just hit 0 units remaining.', v_product.id::text);
    elsif v_new_stock <= v_product.reorder_level then
      insert into public.notifications (type, title, message, entity_id)
      values ('low_stock', 'Low stock: ' || v_product.name, v_product.sku || ' has ' || v_new_stock || ' units left (reorder level: ' || v_product.reorder_level || ').', v_product.id::text);
    end if;
  end loop;

  if p_channel = 'online' and p_shipping is not null then
    insert into public.shipments (
      shipment_code, order_id, customer_name, customer_phone,
      address, city, state, carrier, shipping_cost, status, estimated_delivery
    )
    values (
      'SHP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
      v_order_id,
      coalesce(nullif(p_customer_name, ''), 'Online Customer'),
      coalesce(p_customer_phone, ''),
      coalesce(p_shipping ->> 'address', 'Address pending'),
      coalesce(p_shipping ->> 'city', 'Lagos'),
      coalesce(p_shipping ->> 'state', 'Lagos'),
      coalesce(nullif(p_shipping ->> 'carrier', ''), 'GIG Logistics'),
      coalesce(p_shipping_fee, 0),
      'pending_packing',
      current_date + 3
    );
  end if;

  return v_order_id;
end;
$$;

-- Default store settings row
insert into public.store_settings (id) values (1) on conflict (id) do nothing;
