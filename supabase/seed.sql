-- =============================================================================
-- NurInventory Rich Seed Data (NGN / ₦)
-- Run this in Supabase SQL Editor AFTER running schema.sql
-- =============================================================================

-- 1. Categories
insert into public.categories (name, description) values
  ('Apparel & Outerwear', 'Jackets, shirts, hoodies, and everyday wear'),
  ('Footwear', 'Leather boots, sneakers, loafers, and sandals'),
  ('Accessories', 'Watches, belts, bags, sunglasses, and socks'),
  ('Electronics', 'Audio gear, power banks, and smart accessories'),
  ('Home & Lifestyle', 'Bottles, diffusers, backpacks, and desk essentials')
on conflict (name) do nothing;

-- 2. Suppliers
insert into public.suppliers (name, contact_person, phone, email, address, lead_time_days) values
  ('Kano Leather & Craft Co.', 'Ibrahim Musa', '+234 802 555 0141', 'sales@kanoleather.ng', 'Bompai Industrial Estate, Kano', 6),
  ('Lagos Apparel Wholesale', 'Chioma Okafor', '+234 809 555 0198', 'orders@lagosapparel.ng', '28 Balogun Market Road, Lagos Island', 3),
  ('Eko Tech Distributors', 'Tunde Adeyemi', '+234 803 555 0112', 'supply@ekotech.ng', '12 Otigba Street, Ikeja, Lagos', 2),
  ('Aba Footwear Hub', 'Emeka Nwosu', '+234 805 555 0175', 'hello@abafootwear.ng', 'Ariaria International Market, Aba', 5),
  ('ZaraHome Imports NG', 'Aisha Bello', '+234 806 555 0134', 'trade@zarahomeimports.ng', 'Plot 7 Wuse II, Abuja', 7)
on conflict (name) do nothing;

-- 3. Warehouses / Locations
insert into public.warehouses (name, code, location, is_default) values
  ('Lekki Flagship Store', 'LKK-01', '14 Admiralty Way, Lekki Phase 1, Lagos', true),
  ('Ikeja Fulfillment Hub', 'IKJ-02', '52 Allen Avenue, Ikeja, Lagos', false),
  ('Abuja Pickup Store', 'ABJ-03', '19 Aminu Kano Crescent, Wuse II, Abuja', false)
on conflict (name) do nothing;

-- 4. Products (20 realistic NGN products: healthy stock, low stock, out of stock)
insert into public.products (
  sku, name, category_id, supplier_id, warehouse_id, description, image_url,
  qty_bought, current_stock, wholesale_price, unit_price, reorder_level, channel, status
)
select v.sku, v.name, c.id, s.id, w.id, v.description, v.image_url,
       v.qty_bought, v.current_stock, v.wholesale_price, v.unit_price, v.reorder_level,
       v.channel::public.sales_channel, v.status::public.product_status
from (values
  ('NUR-1001', 'Classic Leather Biker Jacket', 'Apparel & Outerwear', 'Kano Leather & Craft Co.', 'Lekki Flagship Store', 'Full-grain cowhide leather jacket with matte zippers and breathable lining.', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=240&q=80', 40, 22, 68000, 115000, 8, 'both', 'active'),
  ('NUR-1002', 'Western Chelsea Leather Boots', 'Footwear', 'Aba Footwear Hub', 'Ikeja Fulfillment Hub', 'Hand-stitched ankle boots crafted with durable rubberized soles.', 'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=240&q=80', 55, 35, 34000, 62000, 10, 'both', 'active'),
  ('NUR-1003', 'Combed Cotton Crew Socks (3-Pack)', 'Accessories', 'Lagos Apparel Wholesale', 'Lekki Flagship Store', 'Soft breathable white crew socks with reinforced heel and toe.', 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=240&q=80', 120, 48, 3200, 6500, 20, 'both', 'active'),
  ('NUR-1004', 'Urban Runner Knit Sneakers', 'Footwear', 'Aba Footwear Hub', 'Ikeja Fulfillment Hub', 'Lightweight knit upper sneakers ideal for all-day walking and travel.', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=240&q=80', 45, 5, 29000, 54000, 10, 'both', 'active'),
  ('NUR-1005', 'Wireless ANC Over-Ear Headphones', 'Electronics', 'Eko Tech Distributors', 'Ikeja Fulfillment Hub', 'Active noise cancelling Bluetooth 5.3 headphones with 40hr battery.', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=240&q=80', 30, 14, 52000, 89000, 6, 'online', 'active'),
  ('NUR-1006', 'Minimalist Chronograph Watch', 'Accessories', 'ZaraHome Imports NG', 'Lekki Flagship Store', 'Stainless steel case with genuine tan leather strap and quartz movement.', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=240&q=80', 25, 0, 41000, 75000, 5, 'both', 'active'),
  ('NUR-1007', 'Waterproof Roll-Top Backpack', 'Home & Lifestyle', 'Lagos Apparel Wholesale', 'Abuja Pickup Store', '24L laptop commuter backpack with padded 16-inch sleeve.', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=240&q=80', 40, 18, 21000, 38500, 8, 'both', 'active'),
  ('NUR-1008', 'Oversized Heavyweight Cotton Tee', 'Apparel & Outerwear', 'Lagos Apparel Wholesale', 'Lekki Flagship Store', '280gsm organic cotton t-shirt with relaxed drop-shoulder fit.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=240&q=80', 100, 64, 7500, 16000, 20, 'both', 'active'),
  ('NUR-1009', 'Insulated Matte Steel Flask 750ml', 'Home & Lifestyle', 'ZaraHome Imports NG', 'Abuja Pickup Store', 'Double-wall vacuum insulated flask keeping drinks cold 24h or hot 12h.', 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=240&q=80', 60, 4, 9500, 18500, 12, 'online', 'active'),
  ('NUR-1010', 'MagSafe 20000mAh Fast Power Bank', 'Electronics', 'Eko Tech Distributors', 'Ikeja Fulfillment Hub', '65W PD fast-charging power bank with LED percentage indicator.', 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=240&q=80', 50, 27, 22500, 39000, 10, 'both', 'active'),
  ('NUR-1011', 'Hand-Burnished Penny Loafers', 'Footwear', 'Kano Leather & Craft Co.', 'Lekki Flagship Store', 'Polished brown leather slip-on loafers tailored for smart-casual wear.', 'https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=240&q=80', 30, 3, 36000, 68000, 6, 'onsite', 'active'),
  ('NUR-1012', 'Polarized Aviator Sunglasses', 'Accessories', 'ZaraHome Imports NG', 'Lekki Flagship Store', 'UV400 protective lenses with lightweight titanium alloy frame.', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=240&q=80', 40, 0, 14000, 28000, 8, 'both', 'active'),
  ('NUR-1013', 'Smart Fitness Band Pro', 'Electronics', 'Eko Tech Distributors', 'Abuja Pickup Store', 'AMOLED health tracker with heart rate, SpO2, and sleep monitoring.', 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=240&q=80', 35, 19, 26000, 46500, 7, 'online', 'active'),
  ('NUR-1014', 'Indigo Selvedge Denim Jacket', 'Apparel & Outerwear', 'Lagos Apparel Wholesale', 'Ikeja Fulfillment Hub', '14oz rigid denim trucker jacket with copper button hardware.', 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=240&q=80', 32, 6, 28000, 52000, 8, 'both', 'active'),
  ('NUR-1015', 'Cedar & Amber Reed Diffuser 200ml', 'Home & Lifestyle', 'ZaraHome Imports NG', 'Lekki Flagship Store', 'Long-lasting botanical home fragrance with natural rattan reeds.', 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=240&q=80', 48, 31, 11000, 22500, 10, 'onsite', 'active'),
  ('NUR-1016', 'Full-Grain Reversible Leather Belt', 'Accessories', 'Kano Leather & Craft Co.', 'Lekki Flagship Store', 'Black-to-espresso reversible dress belt with brushed steel buckle.', 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=240&q=80', 50, 2, 10500, 21000, 10, 'both', 'active'),
  ('NUR-1017', 'Compact Bluetooth Studio Speaker', 'Electronics', 'Eko Tech Distributors', 'Ikeja Fulfillment Hub', 'IP67 splash-proof portable speaker with deep bass radiator.', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=240&q=80', 28, 12, 31000, 56000, 6, 'both', 'active'),
  ('NUR-1018', 'Linen Blend Resort Shirt', 'Apparel & Outerwear', 'Lagos Apparel Wholesale', 'Abuja Pickup Store', 'Airy short-sleeve shirt tailored for warm coastal weather.', 'https://images.unsplash.com/photo-1596755094514-f87e34085b28?auto=format&fit=crop&w=240&q=80', 45, 0, 13500, 27500, 10, 'online', 'active'),
  ('NUR-1019', 'Crossbody Leather Messenger Bag', 'Accessories', 'Kano Leather & Craft Co.', 'Abuja Pickup Store', 'Structured everyday sling bag fitting tablets up to 11 inches.', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=240&q=80', 22, 9, 32000, 59500, 5, 'both', 'active'),
  ('NUR-1020', 'Minimalist Ceramic Desk Lamp', 'Home & Lifestyle', 'ZaraHome Imports NG', 'Lekki Flagship Store', 'Warm ambient LED bedside and desk lamp with linen shade.', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=240&q=80', 20, 11, 24000, 44000, 4, 'onsite', 'draft')
) as v(sku, name, category_name, supplier_name, warehouse_name, description, image_url, qty_bought, current_stock, wholesale_price, unit_price, reorder_level, channel, status)
join public.categories c on c.name = v.category_name
join public.suppliers s on s.name = v.supplier_name
join public.warehouses w on w.name = v.warehouse_name
on conflict (sku) do nothing;

-- 5. Sample Customers
insert into public.customers (full_name, email, phone, address, city, state) values
  ('Adaeze Eze', 'adaeze.eze@mail.com', '+234 803 442 1829', '22 Bourdillon Road, Ikoyi', 'Lagos', 'Lagos'),
  ('Sadiq Lawal', 'sadiq.lawal@mail.com', '+234 809 331 9920', '10 Maitama Close', 'Abuja', 'FCT'),
  ('Kemi Balogun', 'kemi.b@mail.com', '+234 802 710 4431', '7 Bode Thomas Street, Surulere', 'Lagos', 'Lagos'),
  ('Chinedu Okeke', 'chinedu.o@mail.com', '+234 805 881 2045', '44 Trans Amadi Layout', 'Port Harcourt', 'Rivers'),
  ('Zainab Yusuf', 'zainab.y@mail.com', '+234 806 209 3317', '15 Bodija Estate', 'Ibadan', 'Oyo')
on conflict do nothing;

-- 6. Initial Notifications
insert into public.notifications (type, title, message, is_read, entity_id) values
  ('out_of_stock', 'Out of stock: Minimalist Chronograph Watch', 'NUR-1006 has 0 units available. Reorder from ZaraHome Imports NG.', false, 'NUR-1006'),
  ('out_of_stock', 'Out of stock: Polarized Aviator Sunglasses', 'NUR-1012 has 0 units available. Reorder from ZaraHome Imports NG.', false, 'NUR-1012'),
  ('low_stock', 'Low stock: Full-Grain Reversible Leather Belt', 'NUR-1016 has 2 units remaining (reorder level: 10).', false, 'NUR-1016'),
  ('low_stock', 'Low stock: Hand-Burnished Penny Loafers', 'NUR-1011 has 3 units remaining (reorder level: 6).', false, 'NUR-1011'),
  ('low_stock', 'Low stock: Urban Runner Knit Sneakers', 'NUR-1004 has 5 units remaining (reorder level: 10).', true, 'NUR-1004')
on conflict do nothing;

-- 7. Sample Orders (21 NGN orders spread across the last 6 months)
insert into public.orders (
  order_number, channel, customer_id, customer_name, customer_phone,
  subtotal, discount, tax, shipping_fee, total,
  payment_method, payment_status, status, notes, created_at, updated_at
)
select
  v.order_number,
  v.channel::public.order_channel,
  (select id from public.customers c where c.full_name = v.customer_name limit 1),
  v.customer_name,
  v.customer_phone,
  0,
  v.discount,
  0,
  v.shipping_fee,
  0,
  v.payment_method::public.payment_method,
  v.payment_status::public.payment_status,
  v.status::public.order_status,
  v.notes,
  now() - (v.days_ago || ' days')::interval,
  now() - (v.days_ago || ' days')::interval
from (values
  ('ORD-8421', 'online', 'Adaeze Eze',       '+234 803 442 1829', 0,     4500, 'online_payment', 'paid',     'pending',       'Call on arrival',                 0),
  ('ORD-8420', 'onsite', 'Walk-in Customer', '',                  5000,  0,    'card',           'paid',     'completed',     '',                                0),
  ('ORD-8419', 'online', 'Sadiq Lawal',      '+234 809 331 9920', 0,     6500, 'bank_transfer',  'paid',     'ready_to_ship', '',                                1),
  ('ORD-8418', 'onsite', 'Kemi Balogun',     '+234 802 710 4431', 0,     0,    'card',           'paid',     'completed',     '',                                2),
  ('ORD-8417', 'online', 'Chinedu Okeke',    '+234 805 881 2045', 10000, 7500, 'online_payment', 'paid',     'processing',    '',                                3),
  ('ORD-8416', 'online', 'Zainab Yusuf',     '+234 806 209 3317', 0,     5500, 'bank_transfer',  'paid',     'completed',     '',                                5),
  ('ORD-8415', 'onsite', 'Femi Ogunleye',    '+234 803 912 4401', 0,     0,    'cash',           'paid',     'completed',     '',                                7),
  ('ORD-8414', 'online', 'Ngozi Umeh',       '+234 812 553 7182', 0,     4500, 'online_payment', 'paid',     'completed',     '',                                10),
  ('ORD-8413', 'onsite', 'Yusuf Garba',      '+234 802 331 0821', 5000,  0,    'card',           'paid',     'completed',     '',                                13),
  ('ORD-8412', 'online', 'Tolu Adesina',     '+234 809 884 1230', 0,     6000, 'online_payment', 'paid',     'completed',     '',                                18),
  ('ORD-8411', 'online', 'Halima Bello',     '+234 806 112 9044', 0,     7000, 'bank_transfer',  'paid',     'completed',     '',                                22),
  ('ORD-8410', 'onsite', 'Walk-in Customer', '',                  0,     0,    'cash',           'paid',     'completed',     '',                                26),
  ('ORD-8409', 'online', 'Damilola Aina',    '+234 803 771 5409', 0,     4500, 'online_payment', 'paid',     'completed',     '',                                34),
  ('ORD-8408', 'onsite', 'Bola Martins',     '+234 805 229 8832', 10000, 0,    'card',           'paid',     'completed',     '',                                41),
  ('ORD-8407', 'online', 'Ifeanyi Obi',      '+234 814 662 1903', 0,     6500, 'bank_transfer',  'refunded', 'refunded',      'Customer requested size exchange', 50),
  ('ORD-8406', 'online', 'Rukayat Jimoh',    '+234 802 998 3102', 0,     5000, 'online_payment', 'paid',     'completed',     '',                                65),
  ('ORD-8405', 'onsite', 'Walk-in Customer', '',                  0,     0,    'card',           'paid',     'completed',     '',                                74),
  ('ORD-8404', 'online', 'Segun Akande',     '+234 803 612 7781', 0,     6500, 'online_payment', 'paid',     'completed',     '',                                95),
  ('ORD-8403', 'onsite', 'Chidi Nnadi',      '+234 809 114 2390', 0,     0,    'cash',           'paid',     'completed',     '',                                108),
  ('ORD-8402', 'online', 'Hauwa Sani',       '+234 806 540 1122', 5000,  7500, 'bank_transfer',  'paid',     'completed',     '',                                130),
  ('ORD-8401', 'onsite', 'Walk-in Customer', '',                  0,     0,    'card',           'paid',     'completed',     '',                                155)
) as v(order_number, channel, customer_name, customer_phone, discount, shipping_fee, payment_method, payment_status, status, notes, days_ago)
on conflict (order_number) do nothing;

-- 8. Order Items
insert into public.order_items (
  order_id, product_id, product_name, product_sku, quantity, unit_price, wholesale_price
)
select
  o.id, p.id, p.name, p.sku, v.qty, p.unit_price, p.wholesale_price
from (values
  ('ORD-8421', 'NUR-1001', 1), ('ORD-8421', 'NUR-1003', 2),
  ('ORD-8420', 'NUR-1002', 1), ('ORD-8420', 'NUR-1008', 3),
  ('ORD-8419', 'NUR-1005', 1), ('ORD-8419', 'NUR-1010', 2),
  ('ORD-8418', 'NUR-1015', 2), ('ORD-8418', 'NUR-1019', 1),
  ('ORD-8417', 'NUR-1001', 1), ('ORD-8417', 'NUR-1002', 1), ('ORD-8417', 'NUR-1017', 1),
  ('ORD-8416', 'NUR-1013', 2), ('ORD-8416', 'NUR-1007', 1),
  ('ORD-8415', 'NUR-1008', 4), ('ORD-8415', 'NUR-1016', 1),
  ('ORD-8414', 'NUR-1005', 2),
  ('ORD-8413', 'NUR-1001', 2), ('ORD-8413', 'NUR-1011', 1),
  ('ORD-8412', 'NUR-1004', 2), ('ORD-8412', 'NUR-1010', 1),
  ('ORD-8411', 'NUR-1014', 2), ('ORD-8411', 'NUR-1009', 3),
  ('ORD-8410', 'NUR-1017', 1), ('ORD-8410', 'NUR-1003', 4),
  ('ORD-8409', 'NUR-1001', 1), ('ORD-8409', 'NUR-1005', 1),
  ('ORD-8408', 'NUR-1002', 3), ('ORD-8408', 'NUR-1019', 1),
  ('ORD-8407', 'NUR-1012', 2),
  ('ORD-8406', 'NUR-1001', 2), ('ORD-8406', 'NUR-1007', 2),
  ('ORD-8405', 'NUR-1005', 2), ('ORD-8405', 'NUR-1010', 3),
  ('ORD-8404', 'NUR-1002', 2), ('ORD-8404', 'NUR-1013', 2),
  ('ORD-8403', 'NUR-1001', 3), ('ORD-8403', 'NUR-1008', 5),
  ('ORD-8402', 'NUR-1017', 2), ('ORD-8402', 'NUR-1019', 2),
  ('ORD-8401', 'NUR-1002', 2), ('ORD-8401', 'NUR-1006', 1), ('ORD-8401', 'NUR-1011', 1)
) as v(order_number, sku, qty)
join public.orders o on o.order_number = v.order_number
join public.products p on p.sku = v.sku
where not exists (
  select 1 from public.order_items oi
  where oi.order_id = o.id and oi.product_sku = v.sku
);

-- Recalculate subtotal, 7.5% VAT, and total for seeded orders
update public.orders o
set
  subtotal = sub.subtotal,
  tax = round(sub.subtotal * 0.075),
  total = greatest(0, sub.subtotal - o.discount + round(sub.subtotal * 0.075) + o.shipping_fee)
from (
  select order_id, coalesce(sum(unit_price * quantity), 0) as subtotal
  from public.order_items
  group by order_id
) sub
where o.id = sub.order_id
  and o.order_number between 'ORD-8401' and 'ORD-8421';

-- 9. Sample Shipments
insert into public.shipments (
  shipment_code, order_id, customer_name, customer_phone,
  address, city, state, carrier, tracking_number, shipping_cost,
  status, notes, shipped_at, estimated_delivery, delivered_at, created_at, updated_at
)
select
  v.shipment_code,
  o.id,
  o.customer_name,
  o.customer_phone,
  v.address,
  v.city,
  v.state,
  v.carrier,
  v.tracking_number,
  v.shipping_cost,
  v.status::public.shipment_status,
  v.notes,
  case when v.shipped_days_ago is not null then now() - (v.shipped_days_ago || ' days')::interval else null end,
  current_date + v.eta_offset,
  case when v.delivered_days_ago is not null then now() - (v.delivered_days_ago || ' days')::interval else null end,
  o.created_at,
  o.updated_at
from (values
  ('SHP-3011', 'ORD-8421', '22 Bourdillon Road, Ikoyi',     'Lagos',         'Lagos',  'Kwik Delivery',    'KWK-992014',   4500, 'pending_packing',  'Fragile handle with care',         null, 1,   null),
  ('SHP-3010', 'ORD-8419', '10 Maitama Close',              'Abuja',         'FCT',    'GIG Logistics',    'GIG-7823410',  6500, 'packed',           'Priority air express',             null, 2,   null),
  ('SHP-3009', 'ORD-8417', '44 Trans Amadi Layout',         'Port Harcourt', 'Rivers', 'GIG Logistics',    'GIG-7819204',  7500, 'shipped',          'Dispatched from Ikeja Hub',        2,    1,   null),
  ('SHP-3008', 'ORD-8416', '15 Bodija Estate',              'Ibadan',        'Oyo',    'DHL Nigeria',      'DHL-55210984', 5500, 'out_for_delivery', 'Rider assigned this morning',      4,    0,   null),
  ('SHP-3007', 'ORD-8414', '8 Banana Island Road, Ikoyi',   'Lagos',         'Lagos',  'Kwik Delivery',    'KWK-990182',   4500, 'delivered',        'Signed by reception',              10,   -9,  9),
  ('SHP-3006', 'ORD-8412', '31 Ogunlana Drive, Surulere',   'Lagos',         'Lagos',  'GIG Logistics',    'GIG-7801123',  6000, 'delivered',        '',                                 17,   -16, 16),
  ('SHP-3005', 'ORD-8407', '9 New Haven Avenue',            'Enugu',         'Enugu',  'FedEx / Red Star', 'RSE-4410293',  6500, 'returned',         'Returned unopened — refund issued', 49,  -46, null)
) as v(shipment_code, order_number, address, city, state, carrier, tracking_number, shipping_cost, status, notes, shipped_days_ago, eta_offset, delivered_days_ago)
join public.orders o on o.order_number = v.order_number
on conflict (shipment_code) do nothing;

-- 10. Stock Movements Audit Trail
insert into public.stock_movements (
  product_id, movement_type, quantity_change, previous_qty, new_qty,
  reference_type, reference_id, notes, created_at
)
select
  p.id, v.movement_type::public.stock_movement_type, v.qty_change, v.prev_qty, v.new_qty,
  v.ref_type, v.ref_id, v.notes, now() - (v.days_ago || ' days')::interval
from (values
  ('NUR-1001', 'sale_online', -1, 23, 22, 'order',   'ORD-8421', 'Online order checkout',                0),
  ('NUR-1002', 'sale_onsite', -1, 36, 35, 'order',   'ORD-8420', 'Lekki flagship POS sale',              0),
  ('NUR-1010', 'restock',     15, 12, 27, 'restock', 'PO-209',   'Restock from Eko Tech Distributors',   2),
  ('NUR-1004', 'sale_online', -2, 7,  5,  'order',   'ORD-8412', 'Online order fulfillment',             18),
  ('NUR-1006', 'sale_onsite', -1, 1,  0,  'order',   'ORD-8401', 'Sold last unit in store',              1),
  ('NUR-1012', 'damage',      -2, 2,  0,  'adjust',  'ADJ-014',  'Cracked lenses during inspection',     3)
) as v(sku, movement_type, qty_change, prev_qty, new_qty, ref_type, ref_id, notes, days_ago)
join public.products p on p.sku = v.sku
where not exists (
  select 1 from public.stock_movements sm where sm.reference_id = v.ref_id and sm.product_id = p.id
);

-- 11. Activity Logs
insert into public.activity_logs (actor_name, action, entity_type, entity_id, details, created_at)
select v.actor_name, v.action, v.entity_type, v.entity_id, v.details, now() - (v.days_ago || ' days')::interval
from (values
  ('Amina Abdullahi', 'Created Order',     'order',    'ORD-8421', 'Online order for Adaeze Eze',                        0),
  ('Amina Abdullahi', 'Completed Sale',    'order',    'ORD-8420', 'Onsite POS sale paid via Card',                      0),
  ('Amina Abdullahi', 'Updated Shipment',  'shipment', 'SHP-3008', 'Marked Out for Delivery via DHL Nigeria',            0),
  ('Amina Abdullahi', 'Restocked Product', 'product',  'NUR-1010', 'Added 15 units of MagSafe 20000mAh Fast Power Bank', 2),
  ('Amina Abdullahi', 'Stock Alert',       'product',  'NUR-1006', 'Minimalist Chronograph Watch reached 0 stock',       1)
) as v(actor_name, action, entity_type, entity_id, details, days_ago)
where not exists (
  select 1 from public.activity_logs al where al.action = v.action and al.entity_id = v.entity_id
);
