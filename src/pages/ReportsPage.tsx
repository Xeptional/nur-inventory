import { useMemo, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { useInventory } from '../context/InventoryContext'
import { useTheme } from '../context/ThemeContext'
import { formatCompactNGN, formatNGN, exportToCSV, getStockLevel, formatDateTimeSplit } from '../lib/format'
import { StockStatusBadge } from '../components/StatusBadge'

export function ReportsPage() {
  const { products, orders, shipments, movements, categories, getCategoryName, getSupplierName } = useInventory()
  const { theme } = useTheme()
  const [rangeDays, setRangeDays] = useState<'30' | '90' | 'all'>('all')
  const [activeReport, setActiveReport] = useState<'sales' | 'inventory' | 'reorder' | 'movements'>('sales')

  const validOrders = useMemo(() => {
    const cutoff = rangeDays === 'all' ? 0 : Date.now() - Number(rangeDays) * 86400000
    return orders.filter((o) => {
      if (o.status === 'cancelled' || o.status === 'refunded') return false
      return new Date(o.created_at).getTime() >= cutoff
    })
  }, [orders, rangeDays])

  const summary = useMemo(() => {
    const revenue = validOrders.reduce((s, o) => s + o.total, 0)
    const onsiteRev = validOrders.filter((o) => o.channel === 'onsite').reduce((s, o) => s + o.total, 0)
    const onlineRev = validOrders.filter((o) => o.channel === 'online').reduce((s, o) => s + o.total, 0)
    const cogs = validOrders.reduce(
      (s, o) => s + o.items.reduce((sum, i) => sum + i.wholesale_price * i.quantity, 0),
      0
    )
    const subtotal = validOrders.reduce((s, o) => s + o.subtotal, 0)
    const profit = Math.max(0, subtotal - cogs)
    const shippingSpend = shipments.reduce((s, x) => s + x.shipping_cost, 0)
    const avgOrderValue = validOrders.length > 0 ? revenue / validOrders.length : 0
    return { revenue, onsiteRev, onlineRev, cogs, profit, margin: subtotal > 0 ? (profit / subtotal) * 100 : 0, shippingSpend, avgOrderValue }
  }, [validOrders, shipments])

  const categoryBreakdown = useMemo(() => {
    return categories.map((cat) => {
      const catProds = products.filter((p) => p.category_id === cat.id)
      const stockValue = catProds.reduce((s, p) => s + p.current_stock * p.wholesale_price, 0)
      const retailValue = catProds.reduce((s, p) => s + p.current_stock * p.unit_price, 0)
      const salesRev = validOrders.reduce((sum, o) => {
        return (
          sum +
          o.items.reduce((is, item) => {
            const prod = products.find((p) => p.id === item.product_id)
            return prod?.category_id === cat.id ? is + item.unit_price * item.quantity : is
          }, 0)
        )
      }, 0)
      return { name: cat.name, salesRev, stockValue, retailValue, skuCount: catProds.length }
    })
  }, [categories, products, validOrders])

  const reorderList = useMemo(
    () => products.filter((p) => getStockLevel(p) !== 'in').sort((a, b) => a.current_stock - b.current_stock),
    [products]
  )

  const handleExportCurrent = () => {
    if (activeReport === 'sales') {
      exportToCSV(
        'sales-report-ngn.csv',
        validOrders.map((o) => ({
          OrderNumber: o.order_number,
          Date: o.created_at,
          Channel: o.channel,
          Customer: o.customer_name,
          Subtotal_NGN: o.subtotal,
          Tax_NGN: o.tax,
          Shipping_NGN: o.shipping_fee,
          Total_NGN: o.total,
          Status: o.status,
        }))
      )
    } else if (activeReport === 'inventory') {
      exportToCSV(
        'inventory-valuation-ngn.csv',
        products.map((p) => ({
          SKU: p.sku,
          Name: p.name,
          Category: getCategoryName(p.category_id),
          CurrentStock: p.current_stock,
          WholesalePrice_NGN: p.wholesale_price,
          UnitPrice_NGN: p.unit_price,
          CostValuation_NGN: p.current_stock * p.wholesale_price,
          RetailValuation_NGN: p.current_stock * p.unit_price,
        }))
      )
    } else if (activeReport === 'reorder') {
      exportToCSV(
        'reorder-list.csv',
        reorderList.map((p) => ({
          SKU: p.sku,
          Product: p.name,
          Supplier: getSupplierName(p.supplier_id),
          CurrentStock: p.current_stock,
          ReorderLevel: p.reorder_level,
          SuggestedQty: Math.max(10, p.reorder_level * 2 - p.current_stock),
          EstCost_NGN: Math.max(10, p.reorder_level * 2 - p.current_stock) * p.wholesale_price,
        }))
      )
    } else {
      exportToCSV(
        'stock-movements.csv',
        movements.map((m) => ({
          Date: m.created_at,
          SKU: m.product_sku,
          Product: m.product_name,
          Type: m.movement_type,
          Change: m.quantity_change,
          Before: m.previous_qty,
          After: m.new_qty,
          Reference: m.reference_id,
          Notes: m.notes,
        }))
      )
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Reports &amp; Analytics</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Financial performance, profit margins, inventory valuation, and reorder lists (₦)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={rangeDays}
            onChange={(e) => setRangeDays(e.target.value as '30' | '90' | 'all')}
            className="rounded-xl border border-[#2f454e] bg-[#1a272c] px-3.5 py-2 text-xs font-medium text-slate-200 outline-none"
          >
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f454e] bg-[#1a272c] px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white"
          >
            <Printer className="h-3.5 w-3.5" /> Print PDF
          </button>
          <button
            type="button"
            onClick={handleExportCurrent}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <p className="text-xs text-slate-400">Total Revenue</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">{formatNGN(summary.revenue)}</p>
          <p className="mt-1 text-[11px] text-slate-400">AOV: {formatNGN(summary.avgOrderValue)}</p>
        </div>
        <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <p className="text-xs text-slate-400">Gross Profit</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-300">{formatNGN(summary.profit)}</p>
          <p className="mt-1 text-[11px] text-emerald-400">Margin: {summary.margin.toFixed(1)}%</p>
        </div>
        <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <p className="text-xs text-slate-400">Onsite vs Online</p>
          <p className="mt-1.5 text-lg font-bold tabular-nums text-white">
            {formatCompactNGN(summary.onsiteRev)} <span className="text-slate-500">/</span>{' '}
            <span className="text-sky-300">{formatCompactNGN(summary.onlineRev)}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{validOrders.length} completed orders</p>
        </div>
        <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <p className="text-xs text-slate-400">Total Shipping Spend</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">{formatNGN(summary.shippingSpend)}</p>
          <p className="mt-1 text-[11px] text-slate-400">{shipments.length} tracked shipments</p>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-print">
        {[
          { key: 'sales', label: 'Category Sales & Revenue' },
          { key: 'inventory', label: 'Inventory Valuation' },
          { key: 'reorder', label: `Reorder List (${reorderList.length})` },
          { key: 'movements', label: 'Stock Movement Audit' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveReport(t.key as typeof activeReport)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-xs font-medium transition ${
              activeReport === t.key
                ? 'bg-[#2a3f47] text-emerald-300 ring-1 ring-emerald-500/30'
                : 'bg-[#182328] text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active Report Content */}
      {activeReport === 'sales' && (
        <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">Category Performance</h2>
            <p className="text-xs text-slate-400">Revenue generated vs. current stock value by category</p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#24353c' : '#e2e8f0'} vertical={false} />
                <XAxis dataKey="name" stroke={theme === 'dark' ? '#7c939d' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={theme === 'dark' ? '#7c939d' : '#64748b'} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactNGN(Number(v))} />
                <Tooltip
                  contentStyle={
                    theme === 'dark'
                      ? { backgroundColor: '#131d21', borderColor: '#2b3f47', borderRadius: '10px', fontSize: '12px', color: '#e2e8f0' }
                      : { backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '10px', fontSize: '12px', color: '#0f172a' }
                  }
                  formatter={(v: number) => [formatNGN(v), '']}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="salesRev" name="Sales Revenue" fill="#00c86b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="stockValue" name="Stock Cost Value" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeReport === 'inventory' && (
        <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#344952]/85 text-xs font-semibold text-slate-200">
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Wholesale</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Cost Value</th>
                  <th className="px-5 py-3">Retail Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#23343b]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#1e2d33]">
                    <td className="px-5 py-3 font-mono text-xs text-slate-300">{p.sku}</td>
                    <td className="px-4 py-3 font-medium text-white">{p.name}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-200">{p.current_stock}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-400">{formatNGN(p.wholesale_price)}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-200">{formatNGN(p.unit_price)}</td>
                    <td className="px-4 py-3 tabular-nums text-sky-300 font-medium">{formatNGN(p.current_stock * p.wholesale_price)}</td>
                    <td className="px-5 py-3 tabular-nums text-emerald-300 font-semibold">{formatNGN(p.current_stock * p.unit_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'reorder' && (
        <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#344952]/85 text-xs font-semibold text-slate-200">
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Current</th>
                  <th className="px-4 py-3">Reorder Level</th>
                  <th className="px-4 py-3">Suggested Order</th>
                  <th className="px-4 py-3">Est. Cost</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#23343b]">
                {reorderList.map((p) => {
                  const suggested = Math.max(10, p.reorder_level * 2 - p.current_stock)
                  return (
                    <tr key={p.id} className="hover:bg-[#1e2d33]">
                      <td className="px-5 py-3 font-mono text-xs text-slate-300">{p.sku}</td>
                      <td className="px-4 py-3 font-medium text-white">{p.name}</td>
                      <td className="px-4 py-3 text-xs text-slate-300">{getSupplierName(p.supplier_id)}</td>
                      <td className="px-4 py-3 font-bold tabular-nums text-rose-300">{p.current_stock}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-400">{p.reorder_level}</td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-emerald-300">+{suggested} units</td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-white">{formatNGN(suggested * p.wholesale_price)}</td>
                      <td className="px-5 py-3">
                        <StockStatusBadge currentStock={p.current_stock} reorderLevel={p.reorder_level} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'movements' && (
        <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#344952]/85 text-xs font-semibold text-slate-200">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Change</th>
                  <th className="px-4 py-3">Before → After</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#23343b]">
                {movements.map((m) => {
                  const dt = formatDateTimeSplit(m.created_at)
                  return (
                    <tr key={m.id} className="hover:bg-[#1e2d33]">
                      <td className="px-5 py-3 text-[11px] text-slate-400 whitespace-nowrap">
                        <span className="block text-slate-200">{dt.time}</span>
                        <span>{dt.date}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{m.product_name}</p>
                        <p className="font-mono text-[11px] text-slate-400">{m.product_sku}</p>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-slate-300">
                        {m.movement_type.replace(/_/g, ' ')}
                      </td>
                      <td className={`px-4 py-3 font-bold tabular-nums ${m.quantity_change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {m.quantity_change >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-300">
                        {m.previous_qty} → {m.new_qty}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{m.reference_id || '—'}</td>
                      <td className="px-5 py-3 text-xs text-slate-400">{m.notes}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
