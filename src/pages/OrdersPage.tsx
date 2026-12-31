import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Eye, Trash2, Printer, ShoppingBag, Store, Globe, Search, ScanBarcode } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { useAuth } from '../context/AuthContext'
import { formatNGN, formatDateTimeSplit } from '../lib/format'
import { printOrderReceipt } from '../lib/print'
import { ChannelBadge, OrderStatusBadge, StatusBadge } from '../components/StatusBadge'
import { ProductThumb } from '../components/ProductThumb'
import { Modal } from '../components/Modal'
import { BarcodeScannerModal } from '../components/BarcodeScannerModal'
import { useBarcodeWedge } from '../hooks/useBarcodeWedge'
import type { Order, OrderChannel, OrderStatus, PaymentMethod, PaymentStatus } from '../types/inventory'

const TABS: { key: 'all' | 'onsite' | 'online' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'All Orders' },
  { key: 'onsite', label: 'Onsite' },
  { key: 'online', label: 'Online' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'ready_to_ship', label: 'Ready to Ship' },
  { key: 'completed', label: 'Completed' },
  { key: 'refunded', label: 'Refunded' },
]

export function OrdersPage() {
  const { isAdmin } = useAuth()
  const {
    orders,
    products,
    settings,
    globalSearch,
    findProductByBarcode,
    createOrder,
    updateOrderStatus,
    pushToast,
  } = useInventory()
  const [searchParams, setSearchParams] = useSearchParams()

  const [tab, setTab] = useState<'all' | 'onsite' | 'online' | OrderStatus>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [scanOpen, setScanOpen] = useState(false)

  // New Order Form State
  const [channel, setChannel] = useState<OrderChannel>('onsite')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid')
  const [discount, setDiscount] = useState(0)
  const [shippingFee, setShippingFee] = useState(0)
  const [notes, setNotes] = useState('')
  const [shipAddress, setShipAddress] = useState('')
  const [shipCity, setShipCity] = useState('Lagos')
  const [shipState, setShipState] = useState('Lagos')
  const [shipCarrier, setShipCarrier] = useState('GIG Logistics')
  const [cart, setCart] = useState<{ product_id: string; quantity: number }[]>([])
  const [productQuery, setProductQuery] = useState('')

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true)
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const addProductToCart = useCallback(
    (productId: string) => {
      const prod = products.find((x) => x.id === productId)
      if (!prod) return
      if (prod.current_stock <= 0) {
        pushToast(`${prod.name} is out of stock.`, 'error')
        return
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.product_id === productId)
        if (existing) {
          if (existing.quantity >= prod.current_stock) {
            pushToast(`Only ${prod.current_stock} unit(s) of ${prod.name} available.`, 'error')
            return prev
          }
          return prev.map((i) =>
            i.product_id === productId ? { ...i, quantity: i.quantity + 1 } : i
          )
        }
        return [...prev, { product_id: productId, quantity: 1 }]
      })
    },
    [products, pushToast]
  )

  const handleBarcodeAdd = useCallback(
    (code: string) => {
      const match = findProductByBarcode(code)
      if (!match) {
        pushToast(`No product found for barcode "${code}".`, 'error')
        return
      }
      if (!createOpen) setCreateOpen(true)
      addProductToCart(match.id)
      pushToast(`Added ${match.name} to order.`, 'info')
    },
    [findProductByBarcode, createOpen, addProductToCart, pushToast]
  )

  useBarcodeWedge(handleBarcodeAdd, createOpen && !scanOpen)

  const searchResults = useMemo(() => {
    const q = productQuery.trim().toLowerCase()
    const list = q
      ? products.filter((p) => {
          const hay = `${p.name} ${p.sku} ${p.barcode || ''}`.toLowerCase()
          return hay.includes(q)
        })
      : products
    return list.slice(0, 12)
  }, [products, productQuery])

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    return orders.filter((o) => {
      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_phone}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (tab === 'onsite' || tab === 'online') return o.channel === tab
      if (tab !== 'all') return o.status === tab
      return true
    })
  }, [orders, tab, globalSearch])

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, line) => {
      const p = products.find((x) => x.id === line.product_id)
      return sum + (p ? p.unit_price * line.quantity : 0)
    }, 0)
  }, [cart, products])

  const cartTax = Math.round(cartSubtotal * ((settings.tax_rate || 0) / 100))
  const effectiveShipping = channel === 'online' ? shippingFee : 0
  const cartTotal = Math.max(0, cartSubtotal - discount + cartTax + effectiveShipping)

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    const created = await createOrder({
      channel,
      customer_name: customerName,
      customer_phone: customerPhone,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      discount,
      tax: cartTax,
      shipping_fee: effectiveShipping,
      notes,
      items: cart,
      shipping:
        channel === 'online'
          ? { address: shipAddress, city: shipCity, state: shipState, carrier: shipCarrier }
          : undefined,
    })
    if (created) {
      setCreateOpen(false)
      setCart([])
      setProductQuery('')
      setCustomerName('')
      setCustomerPhone('')
      setDiscount(0)
      setShippingFee(0)
      setNotes('')
      setShipAddress('')
    }
  }

  const onsiteCount = orders.filter((o) => o.channel === 'onsite').length
  const onlineCount = orders.filter((o) => o.channel === 'online').length
  const totalVol = orders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
    .reduce((s, o) => s + o.total, 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Orders</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Unified onsite POS &amp; online store orders
            {isAdmin && ` • Total volume ${formatNGN(totalVol)}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setProductQuery('')
            setCreateOpen(true)
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] transition hover:bg-[#00b05e]"
        >
          <Plus className="h-3.5 w-3.5" /> New Order
        </button>
      </div>

      {/* Quick Summary Pills */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">All Orders</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-white">{orders.length}</p>
          </div>
          <ShoppingBag className="h-5 w-5 text-emerald-400" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">Onsite (In-Store)</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-emerald-300">{onsiteCount}</p>
          </div>
          <Store className="h-5 w-5 text-emerald-400" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">Online (Delivery)</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-sky-300">{onlineCount}</p>
          </div>
          <Globe className="h-5 w-5 text-sky-400" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              tab === t.key
                ? 'bg-[#2a3f47] text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-[#182328] text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#344952]/85 text-xs font-semibold text-slate-200">
                <th className="px-5 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Channel</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#23343b]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-slate-400">
                    No orders found for this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const dt = formatDateTimeSplit(o.created_at)
                  return (
                    <tr key={o.id} className="transition hover:bg-[#1e2d33]">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-emerald-400">
                        {o.order_number}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{o.customer_name}</p>
                        {o.customer_phone && <p className="text-[11px] text-slate-400">{o.customer_phone}</p>}
                      </td>
                      <td className="px-4 py-3"><ChannelBadge channel={o.channel} /></td>
                      <td className="px-4 py-3 tabular-nums text-slate-300">
                        {o.items.reduce((s, i) => s + i.quantity, 0)} units
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-white">
                        {formatNGN(o.total)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={o.payment_status}
                          tone={o.payment_status === 'paid' ? 'emerald' : o.payment_status === 'refunded' ? 'rose' : 'amber'}
                        />
                        <p className="mt-0.5 text-[10px] capitalize text-slate-400">
                          {o.payment_method.replace(/_/g, ' ')}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-400 whitespace-nowrap">
                        <span className="block text-slate-200">{dt.time}</span>
                        <span>{dt.date}</span>
                      </td>
                      <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => printOrderReceipt(o, settings)}
                            title="Print Receipt PDF"
                            className="rounded-lg border border-[#2f454e] bg-[#1d2a30] p-1.5 text-slate-200 hover:border-emerald-500/40"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2f454e] bg-[#1d2a30] px-2.5 py-1.5 text-xs text-slate-200 hover:border-emerald-500/40 hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal with Search Bar & Barcode Scanner */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Order"
        subtitle="Search products by name, SKU, or scan barcode to add directly to cart."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleCreateOrder} className="space-y-5">
          {/* Channel Switch */}
          <div className="grid grid-cols-2 gap-3">
            {(['onsite', 'online'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  setChannel(ch)
                  setShippingFee(ch === 'online' ? 4500 : 0)
                  setPaymentMethod(ch === 'online' ? 'online_payment' : 'card')
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  channel === ch
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#2d424a] bg-[#131c20] text-slate-400 hover:text-white'
                }`}
              >
                {ch === 'onsite' ? <Store className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
                {ch === 'onsite' ? 'Onsite (In-Store POS)' : 'Online (With Shipping)'}
              </button>
            ))}
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Customer Name {channel === 'online' ? '*' : '(optional)'}
              </label>
              <input
                type="text"
                required={channel === 'online'}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={channel === 'onsite' ? 'Walk-in Customer' : 'e.g. Adaeze Eze'}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Phone Number</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+234 803 ..."
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500/70"
              />
            </div>
          </div>

          {/* Product Search + Barcode Scanner + Results */}
          <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-200">Find &amp; Add Products</label>
              <span className="text-[11px] text-slate-400">USB barcode scanner works automatically</span>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && productQuery.trim()) {
                      const exact = findProductByBarcode(productQuery)
                      if (exact) {
                        e.preventDefault()
                        addProductToCart(exact.id)
                        setProductQuery('')
                      }
                    }
                  }}
                  placeholder="Search product name, SKU, or barcode..."
                  className="w-full rounded-xl border border-[#2d424a] bg-[#182328] py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-emerald-500/70"
                />
              </div>
              <button
                type="button"
                onClick={() => setScanOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
              >
                <ScanBarcode className="h-4 w-4" /> Scan
              </button>
            </div>

            <div className="max-h-44 overflow-y-auto divide-y divide-[#223238] rounded-lg border border-[#23343b] bg-[#182328]">
              {searchResults.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">No matching products found.</p>
              ) : (
                searchResults.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2.5 px-3 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ProductThumb src={p.image_url} alt={p.name} className="h-8 w-8" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white">{p.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {p.sku} {p.barcode ? `• ${p.barcode}` : ''} •{' '}
                          <span className={p.current_stock <= 0 ? 'text-rose-400' : p.current_stock <= p.reorder_level ? 'text-amber-300' : 'text-emerald-400'}>
                            {p.current_stock} in stock
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold tabular-nums text-white">{formatNGN(p.unit_price)}</span>
                      <button
                        type="button"
                        disabled={p.current_stock <= 0}
                        onClick={() => addProductToCart(p.id)}
                        className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/30 disabled:opacity-40"
                      >
                        {p.current_stock <= 0 ? 'Out' : '+ Add'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Selected Cart Items */}
            <div className="pt-2">
              <p className="mb-1.5 text-xs font-semibold text-slate-300">
                Cart ({cart.reduce((s, i) => s + i.quantity, 0)} unit(s))
              </p>
              {cart.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#2b3f47] py-3 text-center text-xs text-slate-500">
                  No items in cart yet.
                </p>
              ) : (
                <div className="divide-y divide-[#223238] rounded-lg border border-[#2b3f47] bg-[#182328] px-3">
                  {cart.map((line) => {
                    const p = products.find((x) => x.id === line.product_id)
                    if (!p) return null
                    return (
                      <div key={line.product_id} className="flex items-center justify-between gap-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-white">{p.name}</p>
                          <p className="text-slate-400">{formatNGN(p.unit_price)} each • {p.current_stock} avail</p>
                        </div>
                        <input
                          type="number"
                          min={1}
                          max={p.current_stock}
                          value={line.quantity}
                          onChange={(e) =>
                            setCart((prev) =>
                              prev.map((i) =>
                                i.product_id === line.product_id
                                  ? { ...i, quantity: Math.max(1, Math.min(p.current_stock, Number(e.target.value))) }
                                  : i
                              )
                            )
                          }
                          className="w-16 rounded-lg border border-[#2d424a] bg-[#131c20] px-2 py-1 text-center text-white"
                        />
                        <span className="w-24 text-right font-semibold tabular-nums text-emerald-300">
                          {formatNGN(p.unit_price * line.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCart((prev) => prev.filter((i) => i.product_id !== line.product_id))}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Shipping Fields for Online Orders */}
          {channel === 'online' && (
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-sky-200">Delivery Address *</label>
                <input
                  type="text"
                  required
                  value={shipAddress}
                  onChange={(e) => setShipAddress(e.target.value)}
                  placeholder="Street address & apartment"
                  className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">City / State</label>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={shipCity} onChange={(e) => setShipCity(e.target.value)} placeholder="City" className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white" />
                  <input type="text" value={shipState} onChange={(e) => setShipState(e.target.value)} placeholder="State" className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Courier / Carrier</label>
                <select value={shipCarrier} onChange={(e) => setShipCarrier(e.target.value)} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white">
                  <option value="GIG Logistics">GIG Logistics</option>
                  <option value="Kwik Delivery">Kwik Delivery</option>
                  <option value="DHL Nigeria">DHL Nigeria</option>
                  <option value="FedEx / Red Star">FedEx / Red Star</option>
                  <option value="In-House Rider">In-House Rider</option>
                </select>
              </div>
            </div>
          )}

          {/* Payment & Totals */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white">
                <option value="card">Card / POS</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="online_payment">Online Payment</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Payment Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white">
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="partial">Partial</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Discount (₦)</label>
              <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs tabular-nums text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Shipping Fee (₦)</label>
              <input type="number" min={0} disabled={channel !== 'online'} value={effectiveShipping} onChange={(e) => setShippingFee(Number(e.target.value))} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs tabular-nums text-white disabled:opacity-50" />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300"><span>Subtotal</span><span className="tabular-nums">{formatNGN(cartSubtotal)}</span></div>
            <div className="flex justify-between text-slate-300"><span>VAT ({settings.tax_rate}%)</span><span className="tabular-nums">{formatNGN(cartTax)}</span></div>
            {channel === 'online' && <div className="flex justify-between text-slate-300"><span>Shipping</span><span className="tabular-nums">{formatNGN(effectiveShipping)}</span></div>}
            {discount > 0 && <div className="flex justify-between text-emerald-300"><span>Discount</span><span className="tabular-nums">-{formatNGN(discount)}</span></div>}
            <div className="flex justify-between border-t border-emerald-500/20 pt-2 text-base font-bold text-white">
              <span>Grand Total</span>
              <span className="tabular-nums text-emerald-300">{formatNGN(cartTotal)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-[#2d424a] px-4 py-2 text-xs font-medium text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={cart.length === 0} className="rounded-xl bg-[#00c86b] px-5 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e] disabled:opacity-50">
              Complete Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Order Details / Print Receipt Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.order_number || ''}`}
        subtitle={selectedOrder ? `${selectedOrder.channel.toUpperCase()} • ${selectedOrder.customer_name}` : ''}
        maxWidthClass="max-w-xl"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ChannelBadge channel={selectedOrder.channel} />
                <OrderStatusBadge status={selectedOrder.status} />
              </div>
              {isAdmin && (
                <select
                  value={selectedOrder.status}
                  onChange={(e) => {
                    const st = e.target.value as OrderStatus
                    updateOrderStatus(selectedOrder.id, st)
                    setSelectedOrder({ ...selectedOrder, status: st })
                  }}
                  className="rounded-lg border border-[#2d424a] bg-[#131c20] px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="ready_to_ship">Ready to Ship</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              )}
            </div>

            <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] divide-y divide-[#223238]">
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-white">{item.product_name}</p>
                    <p className="text-slate-400">
                      {item.product_sku} • {item.quantity} × {formatNGN(item.unit_price)}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-white">
                    {formatNGN(item.quantity * item.unit_price)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-xs text-slate-300">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatNGN(selectedOrder.subtotal)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span>-{formatNGN(selectedOrder.discount)}</span></div>
              <div className="flex justify-between"><span>VAT</span><span>{formatNGN(selectedOrder.tax)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{formatNGN(selectedOrder.shipping_fee)}</span></div>
              <div className="flex justify-between border-t border-[#2b3f47] pt-2 text-sm font-bold text-emerald-300">
                <span>Total</span>
                <span>{formatNGN(selectedOrder.total)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => printOrderReceipt(selectedOrder, settings)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
              >
                <Printer className="h-3.5 w-3.5" /> Print Receipt PDF
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Camera Barcode Scanner for Order Cart */}
      <BarcodeScannerModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Scan Barcode to Add to Order"
        onDetected={handleBarcodeAdd}
      />
    </div>
  )
}
