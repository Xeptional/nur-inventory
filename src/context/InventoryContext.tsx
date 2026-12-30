import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import {
  INITIAL_ACTIVITY,
  INITIAL_CATEGORIES,
  INITIAL_MOVEMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_SHIPMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_WAREHOUSES,
} from '../data/mockData'
import type {
  ActivityLog,
  Category,
  CreateOrderInput,
  NotificationItem,
  Order,
  OrderStatus,
  Product,
  ProductInput,
  Shipment,
  ShipmentStatus,
  StockMovement,
  StoreSettings,
  Supplier,
  Warehouse,
} from '../types/inventory'
import { useAuth } from './AuthContext'

const STORAGE_KEY = 'nur_inventory_state_v1'

interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info'
  text: string
}

interface PersistedDemoState {
  products: Product[]
  categories: Category[]
  suppliers: Supplier[]
  warehouses: Warehouse[]
  orders: Order[]
  shipments: Shipment[]
  movements: StockMovement[]
  activity: ActivityLog[]
  notifications: NotificationItem[]
  settings: StoreSettings
}

function loadDemoState(): PersistedDemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as PersistedDemoState
    }
  } catch {
    // ignore corrupt localStorage
  }
  return {
    products: INITIAL_PRODUCTS,
    categories: INITIAL_CATEGORIES,
    suppliers: INITIAL_SUPPLIERS,
    warehouses: INITIAL_WAREHOUSES,
    orders: INITIAL_ORDERS,
    shipments: INITIAL_SHIPMENTS,
    movements: INITIAL_MOVEMENTS,
    activity: INITIAL_ACTIVITY,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
  }
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

interface InventoryContextValue {
  loading: boolean
  globalSearch: string
  setGlobalSearch: (q: string) => void
  products: Product[]
  categories: Category[]
  suppliers: Supplier[]
  warehouses: Warehouse[]
  orders: Order[]
  shipments: Shipment[]
  movements: StockMovement[]
  activity: ActivityLog[]
  notifications: NotificationItem[]
  settings: StoreSettings
  toasts: ToastMessage[]
  dismissToast: (id: string) => void
  pushToast: (text: string, type?: ToastMessage['type']) => void
  // Helpers
  getCategoryName: (id: string) => string
  getSupplierName: (id: string) => string
  getWarehouseName: (id: string) => string
  findProductByBarcode: (code: string) => Product | undefined
  // Product ops
  addProduct: (input: ProductInput) => Promise<void>
  updateProduct: (id: string, input: Partial<ProductInput>) => Promise<void>
  deleteProducts: (ids: string[]) => Promise<void>
  restockProduct: (id: string, qtyAdded: number, newWholesalePrice?: number, notes?: string) => Promise<void>
  uploadProductImage: (file: File) => Promise<string>
  // Order ops
  createOrder: (input: CreateOrderInput) => Promise<Order | null>
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>
  // Shipment ops
  updateShipment: (id: string, patch: Partial<Pick<Shipment, 'status' | 'carrier' | 'tracking_number' | 'shipping_cost' | 'estimated_delivery' | 'notes'>>) => Promise<void>
  // Supporting CRUD
  addCategory: (name: string, description: string) => Promise<Category | null>
  deleteCategory: (id: string) => Promise<void>
  addSupplier: (supplier: Omit<Supplier, 'id'>) => Promise<Supplier | null>
  deleteSupplier: (id: string) => Promise<void>
  addWarehouse: (warehouse: Omit<Warehouse, 'id'>) => Promise<void>
  updateSettings: (settings: StoreSettings) => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  resetDemoData: () => void
  refreshData: () => Promise<void>
}

const InventoryContext = createContext<InventoryContextValue | null>(null)

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const { user, isDemoMode } = useAuth()
  const [loading, setLoading] = useState(true)
  const [globalSearch, setGlobalSearch] = useState('')
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const [state, setState] = useState<PersistedDemoState>(() => loadDemoState())

  const pushToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast')
    setToasts((prev) => [...prev, { id, type, text }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Persist demo state whenever it changes
  useEffect(() => {
    if (isDemoMode) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    }
  }, [state, isDemoMode])

  const refreshData = useCallback(async () => {
    if (isDemoMode || !supabase || !user) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [
        catRes,
        supRes,
        whRes,
        prodRes,
        ordRes,
        shpRes,
        movRes,
        actRes,
        notRes,
        setRes,
      ] = await Promise.all([
        supabase.from('categories').select('*').order('name'),
        supabase.from('suppliers').select('*').order('name'),
        supabase.from('warehouses').select('*').order('name'),
        supabase.from('products').select('*').order('updated_at', { ascending: false }),
        supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
        supabase.from('shipments').select('*, orders(order_number)').order('created_at', { ascending: false }),
        supabase.from('stock_movements').select('*, products(name, sku)').order('created_at', { ascending: false }).limit(120),
        supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      ])

      if (prodRes.error) {
        pushToast(`Could not load products: ${prodRes.error.message}`, 'error')
      }

      const mappedOrders: Order[] = (ordRes.data ?? []).map((o: Record<string, unknown>) => ({
        id: o.id as string,
        order_number: o.order_number as string,
        channel: o.channel as Order['channel'],
        customer_name: o.customer_name as string,
        customer_phone: (o.customer_phone as string) || '',
        items: ((o.order_items as Record<string, unknown>[]) ?? []).map((i) => ({
          id: i.id as string,
          order_id: i.order_id as string,
          product_id: (i.product_id as string) || '',
          product_name: i.product_name as string,
          product_sku: i.product_sku as string,
          quantity: Number(i.quantity),
          unit_price: Number(i.unit_price),
          wholesale_price: Number(i.wholesale_price),
        })),
        subtotal: Number(o.subtotal),
        discount: Number(o.discount),
        tax: Number(o.tax),
        shipping_fee: Number(o.shipping_fee),
        total: Number(o.total),
        payment_method: o.payment_method as Order['payment_method'],
        payment_status: o.payment_status as Order['payment_status'],
        status: o.status as Order['status'],
        notes: (o.notes as string) || '',
        created_by_name: user.full_name,
        created_at: o.created_at as string,
        updated_at: o.updated_at as string,
      }))

      const mappedShipments: Shipment[] = (shpRes.data ?? []).map((s: Record<string, unknown>) => ({
        id: s.id as string,
        shipment_code: s.shipment_code as string,
        order_id: s.order_id as string,
        order_number: ((s.orders as { order_number?: string } | null)?.order_number) || '—',
        customer_name: s.customer_name as string,
        customer_phone: (s.customer_phone as string) || '',
        address: s.address as string,
        city: (s.city as string) || '',
        state: (s.state as string) || '',
        carrier: s.carrier as string,
        tracking_number: (s.tracking_number as string) || '',
        shipping_cost: Number(s.shipping_cost),
        status: s.status as ShipmentStatus,
        notes: (s.notes as string) || '',
        shipped_at: (s.shipped_at as string) || null,
        estimated_delivery: (s.estimated_delivery as string) || null,
        delivered_at: (s.delivered_at as string) || null,
        created_at: s.created_at as string,
        updated_at: s.updated_at as string,
      }))

      const mappedMovements: StockMovement[] = (movRes.data ?? []).map((m: Record<string, unknown>) => ({
        id: m.id as string,
        product_id: m.product_id as string,
        product_name: ((m.products as { name?: string } | null)?.name) || 'Deleted product',
        product_sku: ((m.products as { sku?: string } | null)?.sku) || '—',
        movement_type: m.movement_type as StockMovement['movement_type'],
        quantity_change: Number(m.quantity_change),
        previous_qty: Number(m.previous_qty),
        new_qty: Number(m.new_qty),
        reference_id: (m.reference_id as string) || '',
        notes: (m.notes as string) || '',
        actor_name: user.full_name,
        created_at: m.created_at as string,
      }))

      setState({
        categories: (catRes.data as Category[]) ?? [],
        suppliers: (supRes.data as Supplier[]) ?? [],
        warehouses: (whRes.data as Warehouse[]) ?? [],
        products: (prodRes.data ?? []).map((p: Record<string, unknown>) => {
          const singleUrl = (p.image_url as string) || ''
          const rawUrls = Array.isArray(p.image_urls) ? (p.image_urls as string[]).filter(Boolean) : []
          const imageUrls = rawUrls.length ? rawUrls : singleUrl ? [singleUrl] : []
          return {
            id: p.id as string,
            sku: String(p.sku ?? ''),
            barcode: p.barcode === null || p.barcode === undefined ? '' : String(p.barcode).trim(),
            name: String(p.name ?? ''),
            category_id: (p.category_id as string) || '',
            supplier_id: (p.supplier_id as string) || '',
            warehouse_id: (p.warehouse_id as string) || '',
            description: (p.description as string) || '',
            image_url: imageUrls[0] || singleUrl,
            image_urls: imageUrls,
            qty_bought: Number(p.qty_bought),
            current_stock: Number(p.current_stock),
            wholesale_price: Number(p.wholesale_price),
            unit_price: Number(p.unit_price),
            reorder_level: Number(p.reorder_level),
            channel: p.channel as Product['channel'],
            status: p.status as Product['status'],
            created_at: p.created_at as string,
            updated_at: p.updated_at as string,
          }
        }),
        orders: mappedOrders,
        shipments: mappedShipments,
        movements: mappedMovements,
        activity: (actRes.data as ActivityLog[]) ?? [],
        notifications: (notRes.data as NotificationItem[]) ?? [],
        settings: setRes.data ? (setRes.data as StoreSettings) : INITIAL_SETTINGS,
      })
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to load data from Supabase.', 'error')
    } finally {
      setLoading(false)
    }
  }, [isDemoMode, user, pushToast])

  useEffect(() => {
    refreshData()
  }, [refreshData])

  const getCategoryName = useCallback(
    (id: string) => state.categories.find((c) => c.id === id)?.name || 'Uncategorized',
    [state.categories]
  )
  const getSupplierName = useCallback(
    (id: string) => state.suppliers.find((s) => s.id === id)?.name || 'Unknown Supplier',
    [state.suppliers]
  )
  const getWarehouseName = useCallback(
    (id: string) => state.warehouses.find((w) => w.id === id)?.name || 'Main Store',
    [state.warehouses]
  )
  const findProductByBarcode = useCallback(
    (code: string) => {
      const normalized = code.trim().toLowerCase()
      if (!normalized) return undefined
      return state.products.find(
        (p) =>
          (p.barcode && String(p.barcode).trim().toLowerCase() === normalized) ||
          String(p.sku).trim().toLowerCase() === normalized
      )
    },
    [state.products]
  )

  const addProduct = async (input: ProductInput) => {
    const actor = user?.full_name || 'Admin'
    const now = new Date().toISOString()

    const normalizedUrls = (input.image_urls?.length ? input.image_urls : input.image_url ? [input.image_url] : []).filter(Boolean)
    const primaryUrl = normalizedUrls[0] || ''

    if (!isDemoMode && supabase) {
      const { data, error } = await supabase
        .from('products')
        .insert({
          sku: input.sku,
          barcode: input.barcode.trim() || null,
          name: input.name,
          category_id: input.category_id || null,
          supplier_id: input.supplier_id || null,
          warehouse_id: input.warehouse_id || null,
          description: input.description,
          image_url: primaryUrl || null,
          image_urls: normalizedUrls,
          qty_bought: input.qty_bought,
          current_stock: input.current_stock,
          wholesale_price: input.wholesale_price,
          unit_price: input.unit_price,
          reorder_level: input.reorder_level,
          channel: input.channel,
          status: input.status,
        })
        .select()
        .single()
      if (error) {
        pushToast(error.message, 'error')
        throw error
      }
      await supabase.from('stock_movements').insert({
        product_id: data.id,
        movement_type: 'purchase',
        quantity_change: input.current_stock,
        previous_qty: 0,
        new_qty: input.current_stock,
        reference_type: 'product',
        reference_id: input.sku,
        notes: 'Initial inventory purchase',
        created_by: user?.id ?? null,
      })
      await supabase.from('activity_logs').insert({
        actor_id: user?.id ?? null,
        actor_name: actor,
        action: 'Added Product',
        entity_type: 'product',
        entity_id: input.sku,
        details: `Added ${input.name} (${input.qty_bought} units)`,
      })
      await refreshData()
      pushToast(`${input.name} added to inventory.`)
      return
    }

    const newProd: Product = {
      ...input,
      id: uid('prod'),
      created_at: now,
      updated_at: now,
    }
    const newMov: StockMovement = {
      id: uid('mov'),
      product_id: newProd.id,
      product_name: newProd.name,
      product_sku: newProd.sku,
      movement_type: 'purchase',
      quantity_change: newProd.current_stock,
      previous_qty: 0,
      new_qty: newProd.current_stock,
      reference_id: newProd.sku,
      notes: 'Initial inventory purchase',
      actor_name: actor,
      created_at: now,
    }
    const newAct: ActivityLog = {
      id: uid('act'),
      actor_name: actor,
      action: 'Added Product',
      entity_type: 'product',
      entity_id: newProd.sku,
      details: `Added ${newProd.name} (${newProd.qty_bought} units)`,
      created_at: now,
    }
    setState((prev) => ({
      ...prev,
      products: [newProd, ...prev.products],
      movements: [newMov, ...prev.movements],
      activity: [newAct, ...prev.activity],
    }))
    pushToast(`${input.name} added to inventory.`)
  }

  const updateProduct = async (id: string, input: Partial<ProductInput>) => {
    const actor = user?.full_name || 'Admin'
    const now = new Date().toISOString()

    if (!isDemoMode && supabase) {
      const urls = input.image_urls !== undefined ? input.image_urls.filter(Boolean) : undefined
      const { error } = await supabase
        .from('products')
        .update({
          ...input,
          barcode: input.barcode !== undefined ? input.barcode.trim() || null : undefined,
          image_urls: urls,
          image_url: urls !== undefined ? urls[0] || null : input.image_url,
          category_id: input.category_id === '' ? null : input.category_id,
          supplier_id: input.supplier_id === '' ? null : input.supplier_id,
          warehouse_id: input.warehouse_id === '' ? null : input.warehouse_id,
        })
        .eq('id', id)
      if (error) {
        pushToast(error.message, 'error')
        throw error
      }
      await refreshData()
      pushToast('Product updated.')
      return
    }

    setState((prev) => {
      const existing = prev.products.find((p) => p.id === id)
      const products = prev.products.map((p) =>
        p.id === id ? { ...p, ...input, updated_at: now } : p
      )
      const activity = existing
        ? [
            {
              id: uid('act'),
              actor_name: actor,
              action: 'Updated Product',
              entity_type: 'product',
              entity_id: existing.sku,
              details: `Updated ${input.name || existing.name}`,
              created_at: now,
            },
            ...prev.activity,
          ]
        : prev.activity
      return { ...prev, products, activity }
    })
    pushToast('Product updated.')
  }

  const deleteProducts = async (ids: string[]) => {
    if (!ids.length) return
    if (!isDemoMode && supabase) {
      const { error } = await supabase.from('products').delete().in('id', ids)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await refreshData()
      pushToast(`Deleted ${ids.length} product(s).`)
      return
    }
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => !ids.includes(p.id)),
      activity: [
        {
          id: uid('act'),
          actor_name: user?.full_name || 'Admin',
          action: 'Deleted Products',
          entity_type: 'product',
          entity_id: `${ids.length} items`,
          details: `Removed ${ids.length} selected product(s) from inventory`,
          created_at: new Date().toISOString(),
        },
        ...prev.activity,
      ],
    }))
    pushToast(`Deleted ${ids.length} product(s).`)
  }

  const restockProduct = async (
    id: string,
    qtyAdded: number,
    newWholesalePrice?: number,
    notes = 'Supplier restock'
  ) => {
    if (qtyAdded <= 0) return
    const target = state.products.find((p) => p.id === id)
    if (!target) return
    const now = new Date().toISOString()
    const actor = user?.full_name || 'Admin'
    const newQty = target.current_stock + qtyAdded
    const newQtyBought = target.qty_bought + qtyAdded

    if (!isDemoMode && supabase) {
      const { error } = await supabase
        .from('products')
        .update({
          current_stock: newQty,
          qty_bought: newQtyBought,
          wholesale_price: newWholesalePrice ?? target.wholesale_price,
        })
        .eq('id', id)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await supabase.from('stock_movements').insert({
        product_id: id,
        movement_type: 'restock',
        quantity_change: qtyAdded,
        previous_qty: target.current_stock,
        new_qty: newQty,
        reference_type: 'restock',
        reference_id: target.sku,
        notes,
        created_by: user?.id ?? null,
      })
      await supabase.from('activity_logs').insert({
        actor_id: user?.id ?? null,
        actor_name: actor,
        action: 'Restocked Product',
        entity_type: 'product',
        entity_id: target.sku,
        details: `Added ${qtyAdded} units to ${target.name} (${target.current_stock} → ${newQty})`,
      })
      await refreshData()
      pushToast(`Restocked ${target.name} (+${qtyAdded} units).`)
      return
    }

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id
          ? {
              ...p,
              current_stock: newQty,
              qty_bought: newQtyBought,
              wholesale_price: newWholesalePrice ?? p.wholesale_price,
              updated_at: now,
            }
          : p
      ),
      movements: [
        {
          id: uid('mov'),
          product_id: id,
          product_name: target.name,
          product_sku: target.sku,
          movement_type: 'restock',
          quantity_change: qtyAdded,
          previous_qty: target.current_stock,
          new_qty: newQty,
          reference_id: 'PO-' + Math.floor(210 + Math.random() * 80),
          notes,
          actor_name: actor,
          created_at: now,
        },
        ...prev.movements,
      ],
      activity: [
        {
          id: uid('act'),
          actor_name: actor,
          action: 'Restocked Product',
          entity_type: 'product',
          entity_id: target.sku,
          details: `Added ${qtyAdded} units to ${target.name} (${target.current_stock} → ${newQty})`,
          created_at: now,
        },
        ...prev.activity,
      ],
    }))
    pushToast(`Restocked ${target.name} (+${qtyAdded} units).`)
  }

  const uploadProductImage = async (file: File): Promise<string> => {
    if (!isDemoMode && supabase) {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: true })
      if (error) {
        pushToast(`Image upload failed: ${error.message}`, 'error')
        throw error
      }
      const { data } = supabase.storage.from('product-images').getPublicUrl(path)
      return data.publicUrl
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('Could not read image file'))
      reader.readAsDataURL(file)
    })
  }

  const createOrder = async (input: CreateOrderInput): Promise<Order | null> => {
    if (!input.items.length) {
      pushToast('Add at least one product to the order.', 'error')
      return null
    }

    if (!isDemoMode && supabase) {
      const { data: orderId, error } = await supabase.rpc('create_order_atomic', {
        p_channel: input.channel,
        p_customer_name: input.customer_name,
        p_customer_phone: input.customer_phone,
        p_payment_method: input.payment_method,
        p_payment_status: input.payment_status,
        p_discount: input.discount,
        p_tax: input.tax,
        p_shipping_fee: input.shipping_fee,
        p_notes: input.notes,
        p_items: input.items,
        p_shipping: input.channel === 'online' ? input.shipping ?? null : null,
      })
      if (error) {
        pushToast(error.message, 'error')
        return null
      }
      await refreshData()
      pushToast('Order created and stock updated.')
      return state.orders.find((o) => o.id === orderId) ?? null
    }

    // Demo mode atomic validation & creation
    for (const line of input.items) {
      const p = state.products.find((x) => x.id === line.product_id)
      if (!p) {
        pushToast('Selected product no longer exists.', 'error')
        return null
      }
      if (line.quantity <= 0 || line.quantity > p.current_stock) {
        pushToast(`Insufficient stock for ${p.name} (available: ${p.current_stock}).`, 'error')
        return null
      }
    }

    const now = new Date().toISOString()
    const actor = user?.full_name || 'Admin'
    const orderId = uid('ord')
    const orderNumber = `ORD-${8422 + state.orders.length}`
    const items = input.items.map((line, idx) => {
      const p = state.products.find((x) => x.id === line.product_id)!
      return {
        id: `${orderId}-i-${idx}`,
        order_id: orderId,
        product_id: p.id,
        product_name: p.name,
        product_sku: p.sku,
        quantity: line.quantity,
        unit_price: p.unit_price,
        wholesale_price: p.wholesale_price,
      }
    })
    const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0)
    const total = Math.max(0, subtotal - input.discount + input.tax + input.shipping_fee)

    const newOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      channel: input.channel,
      customer_name: input.customer_name.trim() || (input.channel === 'onsite' ? 'Walk-in Customer' : 'Online Customer'),
      customer_phone: input.customer_phone.trim(),
      items,
      subtotal,
      discount: input.discount,
      tax: input.tax,
      shipping_fee: input.shipping_fee,
      total,
      payment_method: input.payment_method,
      payment_status: input.payment_status,
      status: input.channel === 'online' ? 'pending' : 'completed',
      notes: input.notes,
      created_by_name: actor,
      created_at: now,
      updated_at: now,
    }

    setState((prev) => {
      const nextProducts = [...prev.products]
      const nextMovements: StockMovement[] = []
      const nextNotifications: NotificationItem[] = []

      for (const item of items) {
        const idx = nextProducts.findIndex((p) => p.id === item.product_id)
        if (idx === -1) continue
        const prod = nextProducts[idx]
        const newStock = Math.max(0, prod.current_stock - item.quantity)
        nextProducts[idx] = { ...prod, current_stock: newStock, updated_at: now }
        nextMovements.push({
          id: uid('mov'),
          product_id: prod.id,
          product_name: prod.name,
          product_sku: prod.sku,
          movement_type: input.channel === 'online' ? 'sale_online' : 'sale_onsite',
          quantity_change: -item.quantity,
          previous_qty: prod.current_stock,
          new_qty: newStock,
          reference_id: orderNumber,
          notes: `Sold via ${input.channel} order`,
          actor_name: actor,
          created_at: now,
        })
        if (newStock === 0) {
          nextNotifications.push({
            id: uid('not'),
            type: 'out_of_stock',
            title: `Out of stock: ${prod.name}`,
            message: `${prod.sku} just hit 0 units remaining.`,
            is_read: false,
            entity_id: prod.id,
            created_at: now,
          })
        } else if (newStock <= prod.reorder_level) {
          nextNotifications.push({
            id: uid('not'),
            type: 'low_stock',
            title: `Low stock: ${prod.name}`,
            message: `${prod.sku} has ${newStock} units remaining (reorder level: ${prod.reorder_level}).`,
            is_read: false,
            entity_id: prod.id,
            created_at: now,
          })
        }
      }

      const nextShipments = [...prev.shipments]
      if (input.channel === 'online' && input.shipping) {
        const est = new Date()
        est.setDate(est.getDate() + 3)
        nextShipments.unshift({
          id: uid('shp'),
          shipment_code: `SHP-${3012 + prev.shipments.length}`,
          order_id: orderId,
          order_number: orderNumber,
          customer_name: newOrder.customer_name,
          customer_phone: newOrder.customer_phone,
          address: input.shipping.address || 'Address pending',
          city: input.shipping.city || 'Lagos',
          state: input.shipping.state || 'Lagos',
          carrier: input.shipping.carrier || 'GIG Logistics',
          tracking_number: '',
          shipping_cost: input.shipping_fee,
          status: 'pending_packing',
          notes: input.notes,
          shipped_at: null,
          estimated_delivery: est.toISOString().split('T')[0],
          delivered_at: null,
          created_at: now,
          updated_at: now,
        })
        nextNotifications.push({
          id: uid('not'),
          type: 'new_order',
          title: `New online order ${orderNumber}`,
          message: `${newOrder.customer_name} placed an order awaiting packing.`,
          is_read: false,
          entity_id: orderId,
          created_at: now,
        })
      }

      return {
        ...prev,
        products: nextProducts,
        orders: [newOrder, ...prev.orders],
        shipments: nextShipments,
        movements: [...nextMovements, ...prev.movements],
        notifications: [...nextNotifications, ...prev.notifications],
        activity: [
          {
            id: uid('act'),
            actor_name: actor,
            action: 'Created Order',
            entity_type: 'order',
            entity_id: orderNumber,
            details: `${input.channel === 'online' ? 'Online' : 'Onsite'} order for ${newOrder.customer_name}`,
            created_at: now,
          },
          ...prev.activity,
        ],
      }
    })
    pushToast(`Order ${orderNumber} created and stock deducted.`)
    return newOrder
  }

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const order = state.orders.find((o) => o.id === orderId)
    if (!order) return
    const now = new Date().toISOString()

    if (!isDemoMode && supabase) {
      const paymentStatus = status === 'refunded' ? 'refunded' : order.payment_status
      const { error } = await supabase
        .from('orders')
        .update({ status, payment_status: paymentStatus })
        .eq('id', orderId)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await refreshData()
      pushToast(`Order ${order.order_number} marked as ${status.replace(/_/g, ' ')}.`)
      return
    }

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              payment_status: status === 'refunded' ? 'refunded' : o.payment_status,
              updated_at: now,
            }
          : o
      ),
      activity: [
        {
          id: uid('act'),
          actor_name: user?.full_name || 'Admin',
          action: 'Updated Order',
          entity_type: 'order',
          entity_id: order.order_number,
          details: `Changed status to ${status.replace(/_/g, ' ')}`,
          created_at: now,
        },
        ...prev.activity,
      ],
    }))
    pushToast(`Order ${order.order_number} marked as ${status.replace(/_/g, ' ')}.`)
  }

  const updateShipment = async (
    id: string,
    patch: Partial<Pick<Shipment, 'status' | 'carrier' | 'tracking_number' | 'shipping_cost' | 'estimated_delivery' | 'notes'>>
  ) => {
    const now = new Date().toISOString()
    const target = state.shipments.find((s) => s.id === id)
    if (!target) return

    const extra: Partial<Shipment> = {}
    if (patch.status === 'shipped' && !target.shipped_at) extra.shipped_at = now
    if (patch.status === 'delivered') extra.delivered_at = now

    if (!isDemoMode && supabase) {
      const { error } = await supabase.from('shipments').update({ ...patch, ...extra }).eq('id', id)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      if (patch.status === 'delivered') {
        await supabase.from('orders').update({ status: 'completed' }).eq('id', target.order_id)
      }
      await refreshData()
      pushToast(`Shipment ${target.shipment_code} updated.`)
      return
    }

    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === id ? { ...s, ...patch, ...extra, updated_at: now } : s
      ),
      orders:
        patch.status === 'delivered'
          ? prev.orders.map((o) =>
              o.id === target.order_id ? { ...o, status: 'completed', updated_at: now } : o
            )
          : prev.orders,
      activity: [
        {
          id: uid('act'),
          actor_name: user?.full_name || 'Admin',
          action: 'Updated Shipment',
          entity_type: 'shipment',
          entity_id: target.shipment_code,
          details: `Status set to ${(patch.status || target.status).replace(/_/g, ' ')}`,
          created_at: now,
        },
        ...prev.activity,
      ],
    }))
    pushToast(`Shipment ${target.shipment_code} updated.`)
  }

  const addCategory = async (name: string, description: string): Promise<Category | null> => {
    if (!name.trim()) return null
    if (!isDemoMode && supabase) {
      const { data, error } = await supabase.from('categories').insert({ name: name.trim(), description }).select().single()
      if (error) {
        pushToast(error.message, 'error')
        return null
      }
      await refreshData()
      pushToast(`Category "${name.trim()}" added.`)
      return data as Category
    }
    const cat: Category = { id: uid('cat'), name: name.trim(), description }
    setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }))
    pushToast(`Category "${cat.name}" added.`)
    return cat
  }

  const deleteCategory = async (id: string) => {
    if (!isDemoMode && supabase) {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await refreshData()
      return
    }
    setState((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }))
    pushToast('Category removed.')
  }

  const addSupplier = async (supplier: Omit<Supplier, 'id'>): Promise<Supplier | null> => {
    if (!supplier.name.trim()) return null
    if (!isDemoMode && supabase) {
      const { data, error } = await supabase.from('suppliers').insert(supplier).select().single()
      if (error) {
        pushToast(error.message, 'error')
        return null
      }
      await refreshData()
      pushToast(`Supplier "${supplier.name}" added.`)
      return data as Supplier
    }
    const created: Supplier = { id: uid('sup'), ...supplier }
    setState((prev) => ({ ...prev, suppliers: [...prev.suppliers, created] }))
    pushToast(`Supplier "${created.name}" added.`)
    return created
  }

  const deleteSupplier = async (id: string) => {
    if (!isDemoMode && supabase) {
      const { error } = await supabase.from('suppliers').delete().eq('id', id)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await refreshData()
      return
    }
    setState((prev) => ({ ...prev, suppliers: prev.suppliers.filter((s) => s.id !== id) }))
    pushToast('Supplier removed.')
  }

  const addWarehouse = async (warehouse: Omit<Warehouse, 'id'>) => {
    if (!isDemoMode && supabase) {
      const { error } = await supabase.from('warehouses').insert(warehouse)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await refreshData()
      pushToast(`Location "${warehouse.name}" added.`)
      return
    }
    setState((prev) => ({
      ...prev,
      warehouses: [...prev.warehouses, { id: uid('wh'), ...warehouse }],
    }))
    pushToast(`Location "${warehouse.name}" added.`)
  }

  const updateSettings = async (settings: StoreSettings) => {
    if (!isDemoMode && supabase) {
      const { error } = await supabase.from('store_settings').update(settings).eq('id', 1)
      if (error) {
        pushToast(error.message, 'error')
        return
      }
      await refreshData()
      pushToast('Store settings saved.')
      return
    }
    setState((prev) => ({ ...prev, settings }))
    pushToast('Store settings saved.')
  }

  const markNotificationRead = async (id: string) => {
    if (!isDemoMode && supabase) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    }))
  }

  const markAllNotificationsRead = async () => {
    if (!isDemoMode && supabase) {
      await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }))
    pushToast('All notifications marked as read.', 'info')
  }

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY)
    setState({
      products: INITIAL_PRODUCTS,
      categories: INITIAL_CATEGORIES,
      suppliers: INITIAL_SUPPLIERS,
      warehouses: INITIAL_WAREHOUSES,
      orders: INITIAL_ORDERS,
      shipments: INITIAL_SHIPMENTS,
      movements: INITIAL_MOVEMENTS,
      activity: INITIAL_ACTIVITY,
      notifications: INITIAL_NOTIFICATIONS,
      settings: INITIAL_SETTINGS,
    })
    pushToast('Demo data reset to defaults.', 'info')
  }

  return (
    <InventoryContext.Provider
      value={{
        loading,
        globalSearch,
        setGlobalSearch,
        ...state,
        toasts,
        dismissToast,
        pushToast,
        getCategoryName,
        getSupplierName,
        getWarehouseName,
        findProductByBarcode,
        addProduct,
        updateProduct,
        deleteProducts,
        restockProduct,
        uploadProductImage,
        createOrder,
        updateOrderStatus,
        updateShipment,
        addCategory,
        deleteCategory,
        addSupplier,
        deleteSupplier,
        addWarehouse,
        updateSettings,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
        refreshData,
      }}
    >
      {children}
    </InventoryContext.Provider>
  )
}

export function useInventory() {
  const ctx = useContext(InventoryContext)
  if (!ctx) throw new Error('useInventory must be used inside InventoryProvider')
  return ctx
}
