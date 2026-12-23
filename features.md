# NurInventory — Feature Specification

An inventory, sales, and fulfillment management system for a retail store that sells **onsite (in-store)** and **online**.

- **Frontend:** React (Vite, TypeScript, Tailwind CSS)
- **Backend & Storage:** Supabase (PostgreSQL, Auth, Storage, Realtime, Row Level Security)
- **Default Currency:** Nigerian Naira (**NGN / ₦**)
- **UI Direction:** Dark slate/charcoal theme with emerald green accents, collapsible left sidebar navigation, top utility header (global search, notification bell, profile menu), and dense, filterable data tables with bulk actions — inspired by the provided design reference.
- **Seed / Demo Data:** Ships with rich dummy data (products, categories, suppliers, customers, onsite & online orders, shipments, and stock movements) so the app runs immediately before connecting a live Supabase project, plus a matching `supabase/seed.sql` script.

---

## 1. Authentication & Access Control (Login Page)

- **Login Page:** Email and password sign-in powered by Supabase Auth, matching the dark emerald brand theme.
- **Session Management:** Persistent sessions, secure logout, and automatic redirect for unauthenticated users (protected routes).
- **Password Recovery:** "Forgot password" flow and password reset page via Supabase email links.
- **Role-Based Access Control (RBAC):**
  - **Admin / Owner:** Full access to financials, reports, suppliers, user management, and settings.
  - **Manager:** Manage products, inventory, orders, shipping, and view operational reports.
  - **Staff / Cashier:** Record onsite sales, view stock levels, and assist with order fulfillment (restricted from wholesale cost/profit settings if desired).
- **User Profile:** Avatar, display name, role badge, and account preferences in the top header.

---

## 2. Global Layout & Navigation

- **Collapsible Sidebar:**
  - Brand logo & name (`NurInventory`)
  - Primary navigation: **Dashboard**, **Products / Inventory**, **Orders**, **Shipping**, **Reports** *(plus supporting views: **Suppliers**, **Categories**, **Online Channels**)*
  - Secondary / utility navigation: **Settings**, **Activity Log**, **Help & Support**, **Log Out**
- **Top Header Bar:**
  - Global search across products (name/SKU), orders, tracking numbers, and suppliers.
  - Notifications bell with unread badge count (low-stock alerts, out-of-stock alerts, new online orders, delayed shipments).
  - User profile avatar dropdown (Profile, Settings, Log Out).
- **Responsive Design:** Desktop-first table layouts that adapt cleanly for tablet and mobile (collapsible drawer sidebar, horizontal scroll tables).
- **Dark Theme System:** Consistent dark slate surfaces, subtle borders, emerald primary actions/links, and semantic status badges (green = in stock/delivered, amber = low stock/pending, red = out of stock/cancelled, blue = shipped/processing).

---

## 3. Dashboard

High-level snapshot of store health across **onsite** and **online** sales channels.

### KPI Summary Cards
- **Monthly Revenue** (with % change vs. previous month)
- **Total Revenue** (all-time / selectable date range)
- **Total Sales Count** (number of completed orders/transactions)
- **Low Stock Items Count** (items where current stock ≤ re-order level and > 0, clickable to filter)
- **Out of Stock Items Count** (items where current stock = 0, clickable to filter)
- **Gross Profit & Margin** (calculated from unit price vs. wholesale price)
- **Pending Orders / Ready to Ship** (online orders awaiting fulfillment)
- **Total Inventory Value** (cost value at wholesale price & potential retail value at unit price)

### Charts & Insights
- **Revenue Over Time Chart:** Daily/weekly/monthly revenue trend with toggle between combined, **Onsite**, and **Online**.
- **Sales Channel Breakdown:** Comparison of onsite vs. online sales volume and revenue.
- **Top-Selling Products:** Ranked list by units sold and revenue generated.
- **Inventory Status Overview:** Distribution of In Stock, Low Stock, and Out of Stock SKUs.
- **Quick Stock Alerts Panel:** Actionable list of low/out-of-stock products with a one-click **Restock** shortcut.
- **Recent Orders & Activity Feed:** Latest sales, restocks, status updates, and shipments.
- **Date Range Filter:** Today, 7 Days, 30 Days, This Month, This Quarter, This Year, Custom Range.

---

## 4. Products / Inventory Page

Central catalog for managing all products, stock quantities, pricing, and locations.

### Inventory Table
- Columns aligned with the design reference:
  - Selection checkbox (for bulk actions)
  - **SKU** (with optional variation count badge, e.g., sizes/colors)
  - **Product Image** thumbnail
  - **Product Name / Title** (clickable to view/edit details)
  - **Category**
  - **Supplier**
  - **QTY Available** (color-coded for healthy / low / out of stock)
  - **Location / Warehouse** (e.g., Main Store / Online Stock / Warehouse A / multiple locations)
  - **Wholesale Price** & **Unit (Selling) Price**
  - **Last Modified** (date & time)
  - **Status** (`In Stock`, `Low Stock`, `Out of Stock`, `Draft`, `Archived`)
  - Inline **Edit** button & quick actions menu
- **Toolbar Actions:**
  - **Add New Product** button
  - **Bulk Actions** menu (update category, change status, adjust stock, export selected, archive/delete)
  - **List on Online Channel / Publish Toggle** (mark product available onsite only, online only, or both)
- **Search, Filter & Sort:** Filter by category, supplier, stock status (All / In Stock / Low Stock / Out of Stock), channel, and location; sort by name, stock qty, price, or last modified.
- **Pagination & Page Size Control.**
- **CSV Import / Export:** Bulk import products from CSV or export current filtered list.

### Add / Edit Product Form (Modal or Dedicated Page)
- **Required / Core Fields:**
  - **Product Name**
  - **Category** (dropdown with quick-create option)
  - **Supplier** (dropdown with quick-create option)
  - **Quantity Bought** (`qty_bought` — initial/restocked purchase quantity)
  - **Wholesale Price** (cost per unit)
  - **Unit Price** (retail selling price per unit)
  - **Re-order Level** (threshold that triggers low-stock alerts)
- **Recommended Supporting Fields:**
  - **SKU / Product Code** (manual or auto-generated)
  - **Barcode** (optional, useful for onsite checkout)
  - **Product Image Upload** (stored in Supabase Storage)
  - **Description**
  - **Warehouse / Storage Location**
  - **Sales Channel Availability** (`Onsite`, `Online`, or `Both`)
  - **Status** (`Active`, `Draft`, `Archived`)
  - **Product Variations** *(Phase 2 — deferred)* — e.g., size, color with per-variant SKU, price, and stock
- **Live Calculated Helpers:**
  - Unit Profit (`unit_price - wholesale_price`) & Profit Margin (%)
  - Total Batch Cost (`qty_bought × wholesale_price`)
  - Expected Revenue & Profit on batch
- **Quick Restock Action:** Add new purchased quantity to an existing product, optionally update wholesale price, and automatically record a stock movement entry.

---

## 5. Orders Page

Unified order management for both **onsite (in-store)** and **online** sales.

- **Orders Table:** Order #, Date/Time, Customer, Channel (`Onsite` / `Online`), Items Count, Total Amount, Payment Status, Fulfillment Status, Actions.
- **Filter Tabs:** All, Onsite, Online, Pending, Processing, Ready to Ship, Completed, Cancelled, Refunded.
- **Create New Order (Quick Sale / POS Flow):**
  - Select channel (`Onsite` or `Online`)
  - Search and add products from live inventory (with stock validation so you can't oversell)
  - Adjust quantities, apply discount or tax
  - Record customer info (walk-in customer supported for onsite)
  - Select payment method (`Cash`, `Card`, `Bank Transfer`, `Online Payment`) and payment status (`Paid`, `Unpaid`, `Partial`, `Refunded`)
  - Automatically deduct sold quantities from inventory and update low/out-of-stock status
- **Order Details View:**
  - Full line-item breakdown, unit prices, subtotal, discounts, tax, shipping fee, grand total
  - Linked shipping record (for online orders)
  - Order timeline / status history
  - Printable invoice / receipt view
- **Returns, Cancellations & Refunds:**
  - Cancel or refund an order with optional automatic stock restoration back to inventory and audit log entry.

---

## 6. Shipping Page

Fulfillment and delivery tracking for **online orders** (and any onsite orders requiring delivery).

- **Shipments Table:** Shipment ID, Order #, Customer Name, Destination Address, Carrier / Courier, Tracking Number, Shipping Cost, Dispatch Date, Estimated Delivery, Delivery Status, Actions.
- **Fulfillment Pipeline / Statuses:**
  - `Pending Packing` → `Packed / Label Created` → `Shipped / In Transit` → `Out for Delivery` → `Delivered` → `Returned / Failed Delivery`
- **Status Summary Cards:** Awaiting Dispatch, In Transit, Delivered This Month, Delayed / Issues.
- **Create / Update Shipment:**
  - Auto-linked to online orders needing delivery
  - Enter carrier/courier name, tracking number, package weight/notes, shipping cost, and estimated delivery date
  - One-click status updates with timestamps
- **Filters & Search:** Filter by status, carrier, and date range; search by order #, customer, or tracking number.
- **Packing Slip / Delivery Label View:** Clean printable packing slip per shipment.

---

## 7. Reports Page

Analytics, financial insights, and downloadable exports across sales, inventory, and fulfillment.

### Report Categories
- **Sales & Revenue Report:** Daily, weekly, monthly, and yearly sales totals; average order value (AOV); breakdown by **Onsite vs. Online**.
- **Profit & Margin Report:** Revenue vs. cost of goods sold (wholesale price), gross profit, net margin by product, category, and channel.
- **Inventory Valuation & Stock Report:** Current stock on hand, wholesale valuation, retail valuation, slow-moving / dead stock items.
- **Low Stock & Reorder Report:** All items at or below re-order level with suggested reorder quantities and supplier info (ready to share with suppliers).
- **Stock Movement Report:** Audit trail of all stock inflows (purchases/restocks/returns) and outflows (onsite sales, online sales, damaged/expired, manual adjustments).
- **Category & Supplier Performance:** Top categories by revenue/margin and purchase history per supplier.
- **Shipping & Fulfillment Report:** Total shipping costs, delivery status breakdown, average fulfillment time, failed/returned deliveries.

### Report Controls
- Date range picker (with quick presets) and channel/category/supplier filters.
- Interactive charts paired with tabular breakdowns.
- **Export Options:** Download any report as **CSV** (and printable **PDF** view).

---

## 8. Supporting Modules

- **Suppliers Management:** Store supplier name, contact person, phone, email, address, lead time, notes, and linked products / restock history.
- **Categories Management:** Create, edit, and organize product categories with product counts.
- **Activity & Stock Audit Log:** Chronological record of user actions and inventory changes (`Who`, `What`, `Previous Qty`, `New Qty`, `Reason`, `Timestamp`).
- **Notifications Center:** Real-time alerts powered by Supabase when stock hits re-order level, hits zero, or new orders arrive; mark as read.
- **Settings Page:**
  - Store profile (name, logo, address, contact info)
  - Currency symbol, default tax rate, low-stock notification toggle
  - Warehouses / storage locations list
  - User & role management (Admin only)

---

## 9. Technical & Supabase Architecture

### Core Database Tables
| Table | Purpose |
| --- | --- |
| `profiles` | User details, role (`admin`, `manager`, `staff`), avatar |
| `categories` | Product categories |
| `suppliers` | Supplier contacts and metadata |
| `warehouses` | Storage locations (e.g., Storefront, Main Warehouse) |
| `products` | SKU, name, category_id, supplier_id, description, image_url, wholesale_price, unit_price, qty_bought, current_stock, reorder_level, warehouse_id, channel, status, timestamps |
| `product_variants` | *(Optional Phase 2)* Variant SKU, attributes (size/color), price override, stock |
| `stock_movements` | Immutable ledger of stock changes (`purchase`, `sale_onsite`, `sale_online`, `return`, `adjustment`, `damage`) |
| `customers` | Customer directory for online orders and repeat buyers |
| `orders` | Order header, channel (`onsite`/`online`), customer_id, subtotal, discount, tax, shipping_fee, total, payment_method, payment_status, status |
| `order_items` | Line items linking orders to products, qty, unit_price, wholesale_price snapshot |
| `shipments` | Linked to orders; carrier, tracking_number, address, cost, status, shipped_at, delivered_at |
| `activity_logs` | Audit trail for key system events |
| `notifications` | Low stock, out-of-stock, and order alerts |
| `store_settings` | Currency, tax rate, store metadata |

### Supabase Features Used
- **Auth:** Email/password login, session persistence, password reset.
- **Database (PostgreSQL):** Foreign keys, triggers/RPC functions for atomic order creation + stock deduction so stock never drifts out of sync.
- **Row Level Security (RLS):** Enforce access rules per authenticated user role.
- **Storage:** Public/signed bucket for product images and user avatars.
- **Realtime:** Live updates on dashboard metrics, stock levels, orders, and notification badges.

---

## 10. Suggested Build Phases

### Phase 1 — Core MVP
1. Project setup (React + Vite + Tailwind + Supabase client + dark emerald theme layout shell)
2. Supabase schema, RLS policies, and Auth (**Login Page** + protected routes)
3. **Categories**, **Suppliers**, and **Products / Inventory Page** with **Add/Edit Product** + image upload
4. **Orders Page** (create onsite/online orders with automatic stock deduction & stock movement logging)
5. **Shipping Page** (shipment creation, carrier/tracking, status pipeline)
6. **Dashboard** (live KPIs, charts, low/out-of-stock alerts, recent activity)
7. **Reports Page** (revenue, profit, inventory, reorder reports + CSV export)

### Phase 2 — Enhancements
- Product variations (size, color, etc.) & barcode scanning for onsite POS
- Purchase Orders workflow directly to suppliers
- Real-time notifications & email alerts for low/out-of-stock items
- Printable PDF invoices, receipts, and shipping labels
- Multi-warehouse stock transfers
- Online storefront / marketplace sync integrations (e.g., Shopify / WooCommerce webhooks)
