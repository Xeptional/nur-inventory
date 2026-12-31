import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  TrendingUp,
  Wallet,
  ShoppingCart,
  AlertTriangle,
  PackageX,
  Truck,
  PiggyBank,
  Boxes,
  ArrowUpRight,
  Plus,
  ChevronRight,
  PackageCheck,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useInventory } from '../context/InventoryContext'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { formatCompactNGN, formatNGN, formatDateTimeSplit, getStockLevel } from '../lib/format'
import { ChannelBadge, OrderStatusBadge, StockStatusBadge } from '../components/StatusBadge'
import { ProductThumb } from '../components/ProductThumb'
import { Modal } from '../components/Modal'
import type { Product } from '../types/inventory'

export function DashboardPage() {
  const { products, orders, shipments, getCategoryName, restockProduct } = useInventory()
  const { isAdmin } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()

  const [channelFilter, setChannelFilter] = useState<'all' | 'onsite' | 'online'>('all')
  const [restockTarget, setRestockTarget] = useState<Product | null>(null)
  const [restockQty, setRestockQty] = useState(15)

  const gridStroke = theme === 'dark' ? '#24353c' : '#e2e8f0'
  const axisStroke = theme === 'dark' ? '#7c939d' : '#64748b'
  const tooltipStyle =
    theme === 'dark'
      ? { backgroundColor: '#131d21', borderColor: '#2b3f47', borderRadius: '12px', fontSize: '12px', color: '#e2e8f0' }
      : { backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '12px', fontSize: '12px', color: '#0f172a' }

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    const prevMonthDate = new Date(currentYear, currentMonth - 1, 1)
    const prevMonth = prevMonthDate.getMonth()
    const prevYear = prevMonthDate.getFullYear()

    const todayStr = now.toISOString().split('T')[0]
    const todaySalesCount = validOrders.filter((o) => o.created_at.startsWith(todayStr)).length

    const thisMonthOrders = validOrders.filter((o) => {
      const d = new Date(o.created_at)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })
    const lastMonthOrders = validOrders.filter((o) => {
      const d = new Date(o.created_at)
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear
    })

    const monthlyRevenue = thisMonthOrders.reduce((s, o) => s + o.total, 0)
    const lastMonthRevenue = lastMonthOrders.reduce((s, o) => s + o.total, 0)
    const monthlyDelta =
      lastMonthRevenue > 0 ? ((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 12.4

    const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0)
    const totalSales = validOrders.length
    const onsiteRevenue = validOrders.filter((o) => o.channel === 'onsite').reduce((s, o) => s + o.total, 0)
    const onlineRevenue = validOrders.filter((o) => o.channel === 'online').reduce((s, o) => s + o.total, 0)

    const totalCogs = validOrders.reduce(
      (s, o) => s + o.items.reduce((is, item) => is + item.wholesale_price * item.quantity, 0),
      0
    )
    const totalSubtotal = validOrders.reduce((s, o) => s + o.subtotal, 0)
    const grossProfit = Math.max(0, totalSubtotal - totalCogs)
    const marginPct = totalSubtotal > 0 ? (grossProfit / totalSubtotal) * 100 : 0

    const lowStockProducts = products.filter((p) => getStockLevel(p) === 'low')
    const outOfStockProducts = products.filter((p) => getStockLevel(p) === 'out')
    const inStockCount = products.filter((p) => getStockLevel(p) === 'in').length

    const inventoryCostValue = products.reduce((s, p) => s + p.current_stock * p.wholesale_price, 0)
    const inventoryRetailValue = products.reduce((s, p) => s + p.current_stock * p.unit_price, 0)
    const pendingShipments = shipments.filter((s) => s.status !== 'delivered' && s.status !== 'returned').length

    return {
      todaySalesCount,
      monthlyRevenue,
      monthlyDelta,
      totalRevenue,
      totalSales,
      onsiteRevenue,
      onlineRevenue,
      grossProfit,
      marginPct,
      lowStockProducts,
      outOfStockProducts,
      inStockCount,
      inventoryCostValue,
      inventoryRetailValue,
      pendingShipments,
    }
  }, [products, orders, shipments])

  const revenueSeries = useMemo(() => {
    const months: { key: string; label: string; onsite: number; online: number; total: number }[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('en-NG', { month: 'short' }),
        onsite: 0,
        online: 0,
        total: 0,
      })
    }

    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue
      const d = new Date(o.created_at)
      const bucket = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`)
      if (!bucket) continue
      if (o.channel === 'onsite') bucket.onsite += o.total
      else bucket.online += o.total
      bucket.total += o.total
    }
    return months
  }, [orders])

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; sku: string; units: number; revenue: number; image: string }>()
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'refunded') continue
      for (const item of o.items) {
        const prod = products.find((p) => p.id === item.product_id)
        const existing = map.get(item.product_sku) || {
          name: item.product_name,
          sku: item.product_sku,
          units: 0,
          revenue: 0,
          image: prod?.image_url || '',
        }
        existing.units += item.quantity
        existing.revenue += item.quantity * item.unit_price
        map.set(item.product_sku, existing)
      }
    }
    return Array.from(map.values())
      .sort((a, b) => (isAdmin ? b.revenue - a.revenue : b.units - a.units))
      .slice(0, 5)
  }, [orders, products, isAdmin])

  const stockPieData = [
    { name: 'In Stock', value: metrics.inStockCount, color: '#00c86b' },
    { name: 'Low Stock', value: metrics.lowStockProducts.length, color: '#f59e0b' },
    { name: 'Out of Stock', value: metrics.outOfStockProducts.length, color: '#f43f5e' },
  ]

  const alertProducts = [...metrics.outOfStockProducts, ...metrics.lowStockProducts].slice(0, 6)

  const handleQuickRestock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restockTarget || restockQty <= 0) return
    await restockProduct(restockTarget.id, restockQty, restockTarget.wholesale_price, 'Dashboard quick restock')
    setRestockTarget(null)
    setRestockQty(15)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            {isAdmin
              ? 'Live overview across your onsite store & online channels (NGN ₦)'
              : 'Operational overview — today’s orders, stock alerts, and shipments'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f454e] bg-[#1a272c] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
            >
              View Reports <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>
          )}
          <Link
            to="/orders?new=1"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f454e] bg-[#1a272c] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
          >
            New Order <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          </Link>
          {isAdmin && (
            <Link
              to="/products?new=1"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] transition hover:bg-[#00b05e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Product
            </Link>
          )}
        </div>
      </div>

      {/* Admin Financial KPIs */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Monthly Revenue"
            value={formatNGN(metrics.monthlyRevenue)}
            hint={`${metrics.monthlyDelta >= 0 ? '+' : ''}${metrics.monthlyDelta.toFixed(1)}% vs last month`}
            hintTone={metrics.monthlyDelta >= 0 ? 'emerald' : 'rose'}
            icon={TrendingUp}
            accent="emerald"
          />
          <KpiCard
            title="Total Revenue"
            value={formatCompactNGN(metrics.totalRevenue)}
            hint={`Onsite ${formatCompactNGN(metrics.onsiteRevenue)} • Online ${formatCompactNGN(metrics.onlineRevenue)}`}
            hintTone="slate"
            icon={Wallet}
            accent="sky"
          />
          <KpiCard
            title="Total Sales"
            value={metrics.totalSales.toLocaleString('en-NG')}
            hint={`Gross profit: ${formatCompactNGN(metrics.grossProfit)} (${metrics.marginPct.toFixed(1)}%)`}
            hintTone="emerald"
            icon={ShoppingCart}
            accent="emerald"
          />
          <KpiCard
            title="Inventory Value"
            value={formatCompactNGN(metrics.inventoryCostValue)}
            hint={`Retail potential: ${formatCompactNGN(metrics.inventoryRetailValue)}`}
            hintTone="slate"
            icon={Boxes}
            accent="violet"
          />
        </div>
      )}

      {/* Operational KPI Row (Visible to Admin & Staff) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {!isAdmin && (
          <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
            <div>
              <p className="text-xs font-medium text-slate-400">Today’s Orders</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-300">
                {metrics.todaySalesCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">{metrics.totalSales} total orders</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <PackageCheck className="h-5 w-5" />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate('/products?stock=low')}
          className="group flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4 text-left transition hover:border-amber-500/50"
        >
          <div>
            <p className="text-xs font-medium text-slate-400">Low Stock Items</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-300">
              {metrics.lowStockProducts.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400 group-hover:text-amber-300">
              Click to view →
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/products?stock=out')}
          className="group flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4 text-left transition hover:border-rose-500/50"
        >
          <div>
            <p className="text-xs font-medium text-slate-400">Out of Stock Items</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-300">
              {metrics.outOfStockProducts.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400 group-hover:text-rose-300">
              Needs urgent attention →
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
            <PackageX className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/shipping')}
          className="group flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4 text-left transition hover:border-sky-500/50"
        >
          <div>
            <p className="text-xs font-medium text-slate-400">Active Shipments</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-sky-300">
              {metrics.pendingShipments}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400 group-hover:text-sky-300">
              Track deliveries →
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
            <Truck className="h-5 w-5" />
          </div>
        </button>

        {isAdmin && (
          <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
            <div>
              <p className="text-xs font-medium text-slate-400">Gross Profit Margin</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-300">
                {metrics.marginPct.toFixed(1)}%
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {formatNGN(metrics.grossProfit)} total profit
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <PiggyBank className="h-5 w-5" />
            </div>
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div className={`grid grid-cols-1 gap-5 ${isAdmin ? 'xl:grid-cols-3' : 'xl:grid-cols-2'}`}>
        {isAdmin && (
          <div className="xl:col-span-2 rounded-2xl border border-[#2b3f47] bg-[#182328] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Revenue Trend (Last 6 Months)</h2>
                <p className="text-xs text-slate-400">Compare combined, onsite, and online revenue in ₦</p>
              </div>
              <div className="inline-flex rounded-xl border border-[#2b3f47] bg-[#131d21] p-1 text-xs">
                {(['all', 'onsite', 'online'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setChannelFilter(tab)}
                    className={`rounded-lg px-3 py-1 font-medium capitalize transition ${
                      channelFilter === tab
                        ? 'bg-[#263a42] text-emerald-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab === 'all' ? 'Combined' : tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00c86b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#00c86b" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke={axisStroke}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactNGN(Number(v))}
                  />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatNGN(value), '']} />
                  {(channelFilter === 'all' || channelFilter === 'onsite') && (
                    <Area type="monotone" dataKey="onsite" name="Onsite" stroke="#00c86b" strokeWidth={2.2} fillOpacity={1} fill="url(#emeraldGrad)" />
                  )}
                  {(channelFilter === 'all' || channelFilter === 'online') && (
                    <Area type="monotone" dataKey="online" name="Online" stroke="#38bdf8" strokeWidth={2.2} fillOpacity={1} fill="url(#skyGrad)" />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Inventory Stock Breakdown */}
        <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Stock Health</h2>
            <p className="text-xs text-slate-400">{products.length} total SKUs tracked</p>
          </div>

          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stockPieData} cx="50%" cy="50%" innerRadius={56} outerRadius={80} paddingAngle={4} dataKey="value">
                  {stockPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {stockPieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-300">{item.name}</span>
                </div>
                <span className="font-semibold tabular-nums text-white">{item.value} SKUs</span>
              </div>
            ))}
          </div>
        </div>

        {/* Staff sees Top Movers next to Stock Health */}
        {!isAdmin && (
          <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#25363d] px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">Fast-Moving Items</h2>
                <p className="text-xs text-slate-400">Most requested products by units sold</p>
              </div>
            </div>
            <div className="divide-y divide-[#223238]">
              {topProducts.map((tp, idx) => (
                <div key={tp.sku} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#24353c] text-xs font-semibold text-slate-300">
                      {idx + 1}
                    </span>
                    <ProductThumb src={tp.image} alt={tp.name} className="h-9 w-9" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{tp.name}</p>
                      <p className="text-xs text-slate-400">{tp.sku}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-emerald-300">
                    {tp.units} units sold
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panels */}
      <div className={`grid grid-cols-1 gap-5 ${isAdmin ? 'xl:grid-cols-2' : ''}`}>
        <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
          <div className="flex items-center justify-between border-b border-[#25363d] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-white">Stock Alerts</h2>
              <p className="text-xs text-slate-400">Items at or below re-order level</p>
            </div>
            <Link to="/products?stock=low" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[#223238]">
            {alertProducts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">All products are well stocked!</p>
            ) : (
              alertProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[#1f2e34]/70">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProductThumb src={p.image_url} alt={p.name} className="h-9 w-9" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-emerald-300">{p.name}</p>
                      <p className="text-xs text-slate-400">
                        {p.sku} • {getCategoryName(p.category_id)} • Reorder at {p.reorder_level}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-bold tabular-nums text-white">{p.current_stock} left</p>
                      <StockStatusBadge currentStock={p.current_stock} reorderLevel={p.reorder_level} />
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setRestockTarget(p)
                          setRestockQty(Math.max(10, p.reorder_level * 2))
                        }}
                        className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                      >
                        Restock
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
            <div className="flex items-center justify-between border-b border-[#25363d] px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-white">Top Selling Products</h2>
                <p className="text-xs text-slate-400">Ranked by total sales revenue</p>
              </div>
              <Link to="/reports" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300">
                Full report <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-[#223238]">
              {topProducts.map((tp, idx) => (
                <div key={tp.sku} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#24353c] text-xs font-semibold text-slate-300">
                      {idx + 1}
                    </span>
                    <ProductThumb src={tp.image} alt={tp.name} className="h-9 w-9" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{tp.name}</p>
                      <p className="text-xs text-slate-400">{tp.sku} • {tp.units} units sold</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-emerald-300">
                    {formatNGN(tp.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
        <div className="flex items-center justify-between border-b border-[#25363d] px-5 py-4">
          <h2 className="text-base font-semibold text-white">Recent Orders</h2>
          <Link to="/orders" className="text-xs font-medium text-emerald-400 hover:text-emerald-300">
            View all orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#2c4048]/80 text-xs font-semibold uppercase tracking-wide text-slate-300">
                <th className="px-5 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Items</th>
                {isAdmin && <th className="px-4 py-3">Total</th>}
                <th className="px-4 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#223238]">
              {orders.slice(0, 6).map((o) => {
                const dt = formatDateTimeSplit(o.created_at)
                return (
                  <tr key={o.id} className="transition hover:bg-[#1e2d33]">
                    <td className="px-5 py-3 font-medium text-emerald-300">{o.order_number}</td>
                    <td className="px-4 py-3 text-slate-200">{o.customer_name}</td>
                    <td className="px-4 py-3"><ChannelBadge channel={o.channel} /></td>
                    <td className="px-4 py-3 tabular-nums text-slate-300">
                      {o.items.reduce((s, i) => s + i.quantity, 0)}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 font-semibold tabular-nums text-white">{formatNGN(o.total)}</td>
                    )}
                    <td className="px-4 py-3 text-xs text-slate-400">
                      <span className="block text-slate-200">{dt.time}</span>
                      <span>{dt.date}</span>
                    </td>
                    <td className="px-5 py-3"><OrderStatusBadge status={o.status} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Restock Modal (Admin only) */}
      {isAdmin && (
        <Modal
          open={Boolean(restockTarget)}
          onClose={() => setRestockTarget(null)}
          title={`Restock: ${restockTarget?.name || ''}`}
          subtitle={`Current stock: ${restockTarget?.current_stock ?? 0} • Re-order level: ${restockTarget?.reorder_level ?? 0}`}
          maxWidthClass="max-w-md"
        >
          <form onSubmit={handleQuickRestock} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Quantity Bought (Units to Add)</label>
              <input
                type="number"
                min={1}
                required
                value={restockQty}
                onChange={(e) => setRestockQty(Number(e.target.value))}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
              />
            </div>
            {restockTarget && (
              <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-3 text-xs text-slate-300 space-y-1">
                <div className="flex justify-between">
                  <span>New stock level:</span>
                  <span className="font-semibold text-emerald-300">{restockTarget.current_stock + (restockQty || 0)} units</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated restock cost:</span>
                  <span className="font-semibold text-white">{formatNGN((restockQty || 0) * restockTarget.wholesale_price)}</span>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRestockTarget(null)} className="rounded-xl border border-[#2d424a] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]">
                Confirm Restock
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function KpiCard({
  title,
  value,
  hint,
  hintTone,
  icon: Icon,
  accent,
}: {
  title: string
  value: string
  hint: string
  hintTone: 'emerald' | 'rose' | 'slate'
  icon: React.ComponentType<{ className?: string }>
  accent: 'emerald' | 'sky' | 'violet'
}) {
  const accentMap = {
    emerald: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
    sky: 'bg-sky-500/15 text-sky-400 ring-sky-500/30',
    violet: 'bg-violet-500/15 text-violet-400 ring-violet-500/30',
  }
  const hintMap = {
    emerald: 'text-emerald-400',
    rose: 'text-rose-400',
    slate: 'text-slate-400',
  }
  return (
    <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 transition hover:border-[#395560]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-white">{value}</p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accentMap[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className={`mt-3 text-xs ${hintMap[hintTone]}`}>{hint}</p>
    </div>
  )
}
