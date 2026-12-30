export type UserRole = 'admin' | 'staff'
export type SalesChannel = 'onsite' | 'online' | 'both'
export type OrderChannel = 'onsite' | 'online'
export type ProductStatus = 'active' | 'draft' | 'archived'
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'online_payment'
export type PaymentStatus = 'paid' | 'unpaid' | 'partial' | 'refunded'
export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'ready_to_ship'
  | 'completed'
  | 'cancelled'
  | 'refunded'
export type ShipmentStatus =
  | 'pending_packing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'returned'
export type StockMovementType =
  | 'purchase'
  | 'restock'
  | 'sale_onsite'
  | 'sale_online'
  | 'return'
  | 'adjustment'
  | 'damage'

export interface UserProfile {
  id: string
  full_name: string
  email: string
  role: UserRole
  avatar_url?: string
}

export interface StoreSettings {
  store_name: string
  store_email: string
  store_phone: string
  store_address: string
  currency: string
  currency_symbol: string
  tax_rate: number
  low_stock_notifications: boolean
}

export interface Category {
  id: string
  name: string
  description: string
}

export interface Supplier {
  id: string
  name: string
  contact_person: string
  phone: string
  email: string
  address: string
  lead_time_days: number
}

export interface Warehouse {
  id: string
  name: string
  code: string
  location: string
  is_default: boolean
}

export interface Product {
  id: string
  sku: string
  barcode: string
  name: string
  category_id: string
  supplier_id: string
  warehouse_id: string
  description: string
  image_url: string
  image_urls: string[]
  qty_bought: number
  current_stock: number
  wholesale_price: number
  unit_price: number
  reorder_level: number
  channel: SalesChannel
  status: ProductStatus
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  product_name: string
  product_sku: string
  quantity: number
  unit_price: number
  wholesale_price: number
}

export interface Order {
  id: string
  order_number: string
  channel: OrderChannel
  customer_name: string
  customer_phone: string
  items: OrderItem[]
  subtotal: number
  discount: number
  tax: number
  shipping_fee: number
  total: number
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  status: OrderStatus
  notes: string
  created_by_name: string
  created_at: string
  updated_at: string
}

export interface Shipment {
  id: string
  shipment_code: string
  order_id: string
  order_number: string
  customer_name: string
  customer_phone: string
  address: string
  city: string
  state: string
  carrier: string
  tracking_number: string
  shipping_cost: number
  status: ShipmentStatus
  notes: string
  shipped_at: string | null
  estimated_delivery: string | null
  delivered_at: string | null
  created_at: string
  updated_at: string
}

export interface StockMovement {
  id: string
  product_id: string
  product_name: string
  product_sku: string
  movement_type: StockMovementType
  quantity_change: number
  previous_qty: number
  new_qty: number
  reference_id: string
  notes: string
  actor_name: string
  created_at: string
}

export interface ActivityLog {
  id: string
  actor_name: string
  action: string
  entity_type: string
  entity_id: string
  details: string
  created_at: string
}

export interface NotificationItem {
  id: string
  type: 'low_stock' | 'out_of_stock' | 'new_order' | 'shipment'
  title: string
  message: string
  is_read: boolean
  entity_id: string
  created_at: string
}

export interface ProductInput {
  sku: string
  barcode: string
  name: string
  category_id: string
  supplier_id: string
  warehouse_id: string
  description: string
  image_url: string
  image_urls: string[]
  qty_bought: number
  current_stock: number
  wholesale_price: number
  unit_price: number
  reorder_level: number
  channel: SalesChannel
  status: ProductStatus
}

export interface CreateOrderInput {
  channel: OrderChannel
  customer_name: string
  customer_phone: string
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  discount: number
  tax: number
  shipping_fee: number
  notes: string
  items: { product_id: string; quantity: number }[]
  shipping?: {
    address: string
    city: string
    state: string
    carrier: string
  }
}
