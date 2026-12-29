import React, { useState } from 'react'
import { Plus, Trash2, Database, RotateCcw, MapPin, Phone, Mail, Activity } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { useAuth } from '../context/AuthContext'
import { formatDateTimeSplit } from '../lib/format'
import { Modal } from '../components/Modal'

export function SuppliersPage() {
  const { suppliers, products, addSupplier, deleteSupplier } = useInventory()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    lead_time_days: 5,
  })

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    await addSupplier(form)
    setForm({ name: '', contact_person: '', phone: '', email: '', address: '', lead_time_days: 5 })
    setOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Suppliers</h1>
          <p className="mt-0.5 text-sm text-slate-400">Manage wholesale vendors and restock lead times</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
        >
          <Plus className="h-3.5 w-3.5" /> Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suppliers.map((s) => {
          const linked = products.filter((p) => p.supplier_id === s.id).length
          return (
            <div key={s.id} className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-white">{s.name}</h3>
                    <p className="text-xs text-emerald-400">{s.contact_person || 'Account Manager'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSupplier(s.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                    title="Delete supplier"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                  {s.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-500" /> {s.phone}</p>}
                  {s.email && <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-500" /> {s.email}</p>}
                  {s.address && <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-slate-500" /> {s.address}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[#25363d] pt-3 text-xs">
                <span className="text-slate-400">Lead time: <strong className="text-white">{s.lead_time_days} days</strong></span>
                <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-300">{linked} products</span>
              </div>
            </div>
          )
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Supplier" maxWidthClass="max-w-md">
        <form onSubmit={handleAdd} className="space-y-3">
          <input required placeholder="Supplier Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          <input placeholder="Contact Person" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          <input placeholder="Phone (+234...)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          <input type="number" min={1} placeholder="Lead time (days)" value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: Number(e.target.value) })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-[#2d424a] px-4 py-2 text-xs text-slate-300">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114]">Save Supplier</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export function CategoriesPage() {
  const { categories, products, addCategory, deleteCategory } = useInventory()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await addCategory(name, description)
    setName('')
    setDescription('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Categories</h1>
        <p className="mt-0.5 text-sm text-slate-400">Organize your product catalog for reporting &amp; filtering</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-[#2b3f47] bg-[#182328] p-4 sm:grid-cols-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description (optional)" className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]">
          <Plus className="h-3.5 w-3.5" /> Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => {
          const count = products.filter((p) => p.category_id === c.id).length
          return (
            <div key={c.id} className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-white">{c.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{c.description || 'No description provided.'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCategory(c.id)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs font-medium text-emerald-400">{count} product(s)</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ActivityLogPage() {
  const { activity } = useInventory()
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Activity Log</h1>
        <p className="mt-0.5 text-sm text-slate-400">Audit trail of recent orders, restocks, shipments, and catalog edits</p>
      </div>
      <div className="divide-y divide-[#23343b] rounded-2xl border border-[#2b3f47] bg-[#182328]">
        {activity.map((a) => {
          const dt = formatDateTimeSplit(a.created_at)
          return (
            <div key={a.id} className="flex items-start justify-between gap-4 px-5 py-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {a.action}{' '}
                    <span className="font-mono text-xs text-emerald-400">{a.entity_id}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{a.details}</p>
                  <p className="mt-1 text-[11px] text-slate-500">By {a.actor_name}</p>
                </div>
              </div>
              <div className="text-right text-[11px] text-slate-400 whitespace-nowrap">
                <span className="block text-slate-200">{dt.time}</span>
                <span>{dt.date}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function SettingsPage() {
  const { settings, warehouses, updateSettings, addWarehouse, resetDemoData } = useInventory()
  const { isDemoMode } = useAuth()
  const [form, setForm] = useState(settings)
  const [whName, setWhName] = useState('')
  const [whCode, setWhCode] = useState('')
  const [whLoc, setWhLoc] = useState('')

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateSettings(form)
  }

  const handleAddWh = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!whName.trim()) return
    await addWarehouse({ name: whName.trim(), code: whCode.trim() || 'LOC', location: whLoc.trim(), is_default: false })
    setWhName('')
    setWhCode('')
    setWhLoc('')
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Settings</h1>
        <p className="mt-0.5 text-sm text-slate-400">Store profile, NGN currency, VAT rate, locations &amp; Supabase status</p>
      </div>

      {/* Data Source Card */}
      <div className={`rounded-2xl border p-5 ${isDemoMode ? 'border-amber-500/30 bg-amber-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className={`mt-0.5 h-5 w-5 ${isDemoMode ? 'text-amber-400' : 'text-emerald-400'}`} />
            <div>
              <h2 className="text-sm font-semibold text-white">
                {isDemoMode ? 'Running in Local Demo Mode (Rich NGN Dummy Data)' : 'Connected to Live Supabase Project'}
              </h2>
              <p className="mt-1 text-xs text-slate-300/80">
                {isDemoMode
                  ? 'Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your .env file to switch to live cloud storage. Follow SUPABASE_SETUP.md for the step-by-step walkthrough.'
                  : 'All products, orders, shipments, and uploaded images sync directly with your Supabase PostgreSQL database and Storage.'}
              </p>
            </div>
          </div>
          {isDemoMode && (
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-[#182328] px-3.5 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </button>
          )}
        </div>
      </div>

      {/* Store Settings Form */}
      <form onSubmit={handleSave} className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">Store Profile &amp; Defaults</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Store Name</label>
            <input value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Store Email</label>
            <input type="email" value={form.store_email} onChange={(e) => setForm({ ...form, store_email: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Store Phone</label>
            <input value={form.store_phone} onChange={(e) => setForm({ ...form, store_phone: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Default VAT / Tax Rate (%)</label>
            <input type="number" step="0.1" min={0} value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: Number(e.target.value) })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Currency</label>
            <input value="NGN (₦) — Nigerian Naira" disabled className="w-full rounded-xl border border-[#2d424a] bg-[#131c20]/60 px-3.5 py-2 text-sm text-slate-400" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Store Address</label>
            <input value={form.store_address} onChange={(e) => setForm({ ...form, store_address: e.target.value })} className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm text-white" />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button type="submit" className="rounded-xl bg-[#00c86b] px-5 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]">
            Save Settings
          </button>
        </div>
      </form>

      {/* Warehouses / Locations */}
      <div className="rounded-2xl border border-[#2b3f47] bg-[#182328] p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">Store &amp; Warehouse Locations</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {warehouses.map((w) => (
            <div key={w.id} className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-white">{w.name}</p>
                <span className="font-mono text-[10px] text-emerald-400">{w.code}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{w.location}</p>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddWh} className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 pt-2 border-t border-[#25363d]">
          <input required placeholder="Location name" value={whName} onChange={(e) => setWhName(e.target.value)} className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white" />
          <input placeholder="Code (e.g. KAN-04)" value={whCode} onChange={(e) => setWhCode(e.target.value)} className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white" />
          <input placeholder="Address" value={whLoc} onChange={(e) => setWhLoc(e.target.value)} className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-white" />
          <button type="submit" className="rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/30">
            + Add Location
          </button>
        </form>
      </div>
    </div>
  )
}
