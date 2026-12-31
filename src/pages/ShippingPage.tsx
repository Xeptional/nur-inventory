import React, { useMemo, useState } from 'react'
import { Truck, PackageCheck, Clock, RotateCcw, Pencil, Printer } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { formatNGN, formatShortDate } from '../lib/format'
import { printShipmentSlip } from '../lib/print'
import { ShipmentStatusBadge } from '../components/StatusBadge'
import { Modal } from '../components/Modal'
import type { Shipment, ShipmentStatus } from '../types/inventory'

export function ShippingPage() {
  const { shipments, orders, settings, globalSearch, updateShipment } = useInventory()
  const [statusFilter, setStatusFilter] = useState<'all' | ShipmentStatus>('all')
  const [editing, setEditing] = useState<Shipment | null>(null)
  const [slip, setSlip] = useState<Shipment | null>(null)

  const [form, setForm] = useState({
    carrier: '',
    tracking_number: '',
    shipping_cost: 0,
    estimated_delivery: '',
    status: 'pending_packing' as ShipmentStatus,
    notes: '',
  })

  const openEdit = (s: Shipment) => {
    setEditing(s)
    setForm({
      carrier: s.carrier,
      tracking_number: s.tracking_number,
      shipping_cost: s.shipping_cost,
      estimated_delivery: s.estimated_delivery || '',
      status: s.status,
      notes: s.notes,
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    await updateShipment(editing.id, {
      ...form,
      estimated_delivery: form.estimated_delivery || null,
    })
    setEditing(null)
  }

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    return shipments.filter((s) => {
      if (q) {
        const hay = `${s.shipment_code} ${s.order_number} ${s.customer_name} ${s.tracking_number} ${s.carrier}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      return true
    })
  }, [shipments, statusFilter, globalSearch])

  const counts = {
    awaiting: shipments.filter((s) => s.status === 'pending_packing' || s.status === 'packed').length,
    transit: shipments.filter((s) => s.status === 'shipped' || s.status === 'out_for_delivery').length,
    delivered: shipments.filter((s) => s.status === 'delivered').length,
    returned: shipments.filter((s) => s.status === 'returned').length,
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Shipping &amp; Fulfillment</h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Track online order dispatches, carriers, tracking codes, and delivery costs
        </p>
      </div>

      {/* Status KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">Awaiting Dispatch</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-300">{counts.awaiting}</p>
          </div>
          <Clock className="h-5 w-5 text-amber-400" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">In Transit</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-sky-300">{counts.transit}</p>
          </div>
          <Truck className="h-5 w-5 text-sky-400" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">Delivered</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-300">{counts.delivered}</p>
          </div>
          <PackageCheck className="h-5 w-5 text-emerald-400" />
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-[#2b3f47] bg-[#182328] p-4">
          <div>
            <p className="text-xs text-slate-400">Returned</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-300">{counts.returned}</p>
          </div>
          <RotateCcw className="h-5 w-5 text-rose-400" />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(['all', 'pending_packing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'returned'] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? 'bg-[#2a3f47] text-emerald-300 ring-1 ring-emerald-500/30'
                  : 'bg-[#182328] text-slate-400 hover:text-white'
              }`}
            >
              {st === 'all' ? 'All Shipments' : st.replace(/_/g, ' ')}
            </button>
          )
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#344952]/85 text-xs font-semibold text-slate-200">
                <th className="px-5 py-3.5">Shipment</th>
                <th className="px-4 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer &amp; Destination</th>
                <th className="px-4 py-3.5">Carrier</th>
                <th className="px-4 py-3.5">Tracking #</th>
                <th className="px-4 py-3.5">Cost</th>
                <th className="px-4 py-3.5">ETA</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#23343b]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-slate-400">
                    No shipments match this status.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="transition hover:bg-[#1e2d33]">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-emerald-400">
                      {s.shipment_code}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-200">{s.order_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{s.customer_name}</p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[230px]">
                        {s.address}, {s.city}, {s.state}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{s.carrier}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {s.tracking_number || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-white font-medium">
                      {formatNGN(s.shipping_cost)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                      {formatShortDate(s.estimated_delivery)}
                    </td>
                    <td className="px-4 py-3">
                      <ShipmentStatusBadge status={s.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSlip(s)}
                          title="Packing Slip"
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-[#2a3d45] hover:text-white"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          title="Update Shipment"
                          className="rounded-lg p-1.5 text-emerald-400 hover:bg-emerald-500/15"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Shipment Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Update Shipment — ${editing?.shipment_code || ''}`}
        subtitle={`Order ${editing?.order_number} • ${editing?.customer_name}`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Carrier / Courier</label>
              <select
                value={form.carrier}
                onChange={(e) => setForm({ ...form, carrier: e.target.value })}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-sm text-white"
              >
                <option value="GIG Logistics">GIG Logistics</option>
                <option value="Kwik Delivery">Kwik Delivery</option>
                <option value="DHL Nigeria">DHL Nigeria</option>
                <option value="FedEx / Red Star">FedEx / Red Star</option>
                <option value="In-House Rider">In-House Rider</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Delivery Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ShipmentStatus })}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-sm text-white"
              >
                <option value="pending_packing">Pending Packing</option>
                <option value="packed">Packed</option>
                <option value="shipped">Shipped / In Transit</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered</option>
                <option value="returned">Returned</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Tracking Number</label>
              <input
                type="text"
                value={form.tracking_number}
                onChange={(e) => setForm({ ...form, tracking_number: e.target.value })}
                placeholder="e.g. GIG-789021"
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Shipping Cost (₦)</label>
              <input
                type="number"
                min={0}
                value={form.shipping_cost}
                onChange={(e) => setForm({ ...form, shipping_cost: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm tabular-nums text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Estimated Delivery Date</label>
            <input
              type="date"
              value={form.estimated_delivery}
              onChange={(e) => setForm({ ...form, estimated_delivery: e.target.value })}
              className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Dispatch Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-[#2d424a] px-4 py-2 text-xs text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#00c86b] px-5 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
            >
              Update Shipment
            </button>
          </div>
        </form>
      </Modal>

      {/* Packing Slip Modal */}
      <Modal
        open={Boolean(slip)}
        onClose={() => setSlip(null)}
        title={`Packing Slip — ${slip?.shipment_code || ''}`}
        maxWidthClass="max-w-lg"
      >
        {slip && (() => {
          const linkedOrder = orders.find((o) => o.id === slip.order_id || o.order_number === slip.order_number)
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-4 space-y-2">
                <div className="flex justify-between"><span className="text-slate-400">Order #</span><span className="font-mono font-semibold text-white">{slip.order_number}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Recipient</span><span className="font-semibold text-white">{slip.customer_name}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Phone</span><span className="text-slate-200">{slip.customer_phone || '—'}</span></div>
                <div className="border-t border-[#223238] pt-2">
                  <p className="text-slate-400">Delivery Address</p>
                  <p className="mt-0.5 text-slate-100">{slip.address}, {slip.city}, {slip.state}</p>
                </div>
                <div className="border-t border-[#223238] pt-2 flex justify-between">
                  <span className="text-slate-400">Carrier</span>
                  <span className="text-emerald-300 font-medium">{slip.carrier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tracking #</span>
                  <span className="font-mono text-white">{slip.tracking_number || 'Pending'}</span>
                </div>
              </div>

              <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] divide-y divide-[#223238]">
                <div className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Package Contents
                </div>
                {linkedOrder?.items.length ? (
                  linkedOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between px-4 py-2">
                      <div>
                        <p className="font-medium text-white">{item.product_name}</p>
                        <p className="text-[11px] text-slate-400">{item.product_sku}</p>
                      </div>
                      <span className="font-bold tabular-nums text-emerald-300">×{item.quantity}</span>
                    </div>
                  ))
                ) : (
                  <p className="px-4 py-3 text-slate-400">No linked order items found.</p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => printShipmentSlip(slip, linkedOrder, settings)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Packing Slip PDF
                </button>
              </div>
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}
