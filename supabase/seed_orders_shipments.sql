-- =============================================================================
-- NurInventory Sample Orders, Shipments, Stock Movements & Activity Logs
-- Safe to run standalone in Supabase SQL Editor AFTER schema.sql & seed.sql.
-- Completely idempotent (safe to re-run without creating duplicates).
-- =============================================================================

-- 1. Orders (21 realistic NGN orders spread across the last 6 months)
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

-- 2. Order Items (only insert for seeded orders that don't have items yet)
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

-- 3. Recalculate subtotal, 7.5% VAT, and grand total for all seeded orders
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

-- 4. Shipments (7 realistic shipments across every fulfillment stage)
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

-- 5. Stock Movements Audit Trail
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

-- 6. Activity Log Entries
insert into public.activity_logs (actor_name, action, entity_type, entity_id, details, created_at)
select v.actor_name, v.action, v.entity_type, v.entity_id, v.details, now() - (v.days_ago || ' days')::interval
from (values
  ('Amina Abdullahi', 'Created Order',    'order',    'ORD-8421', 'Online order for Adaeze Eze',                        0),
  ('Amina Abdullahi', 'Completed Sale',   'order',    'ORD-8420', 'Onsite POS sale paid via Card',                      0),
  ('Amina Abdullahi', 'Updated Shipment', 'shipment', 'SHP-3008', 'Marked Out for Delivery via DHL Nigeria',            0),
  ('Amina Abdullahi', 'Restocked Product','product',  'NUR-1010', 'Added 15 units of MagSafe 20000mAh Fast Power Bank', 2),
  ('Amina Abdullahi', 'Stock Alert',      'product',  'NUR-1006', 'Minimalist Chronograph Watch reached 0 stock',       1)
) as v(actor_name, action, entity_type, entity_id, details, days_ago)
where not exists (
  select 1 from public.activity_logs al where al.action = v.action and al.entity_id = v.entity_id
);
