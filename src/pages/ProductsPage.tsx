import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Plus,
  Filter,
  Pencil,
  Trash2,
  Download,
  RefreshCw,
  Upload,
  ChevronRight,
  PackagePlus,
  Printer,
  Eye,
  ScanBarcode,
  Wand2,
} from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { useAuth } from '../context/AuthContext'
import {
  formatNGN,
  formatDateTimeSplit,
  getStockLevel,
  generateSKU,
  exportToCSV,
} from '../lib/format'
import { printProductDocument, printProductsCatalog } from '../lib/print'
import { ProductThumb } from '../components/ProductThumb'
import { StockStatusBadge } from '../components/StatusBadge'
import { Modal } from '../components/Modal'
import { ImageCarousel } from '../components/ImageCarousel'
import { BarcodeScannerModal } from '../components/BarcodeScannerModal'
import { useBarcodeWedge } from '../hooks/useBarcodeWedge'
import type { Product, ProductInput, SalesChannel, ProductStatus } from '../types/inventory'

export function ProductsPage() {
  const { isAdmin } = useAuth()
  const {
    products,
    categories,
    suppliers,
    warehouses,
    settings,
    globalSearch,
    setGlobalSearch,
    getCategoryName,
    getSupplierName,
    getWarehouseName,
    findProductByBarcode,
    addProduct,
    updateProduct,
    deleteProducts,
    restockProduct,
    uploadProductImage,
    addCategory,
    addSupplier,
    pushToast,
  } = useInventory()

  const [searchParams, setSearchParams] = useSearchParams()

  const [categoryFilter, setCategoryFilter] = useState('all')
  const [supplierFilter, setSupplierFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'low' | 'out'>(
    (searchParams.get('stock') as 'all' | 'in' | 'low' | 'out') || 'all'
  )
  const [channelFilter, setChannelFilter] = useState<'all' | SalesChannel>('all')
  const [showFilters, setShowFilters] = useState(Boolean(searchParams.get('stock')))
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [actionMenuOpen, setActionMenuOpen] = useState(false)

  // View Product Modal
  const [viewing, setViewing] = useState<Product | null>(null)

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingImg, setUploadingImg] = useState(false)
  const [urlInput, setUrlInput] = useState('')

  // Barcode scanner modals
  const [scanForSearchOpen, setScanForSearchOpen] = useState(false)
  const [scanForFormOpen, setScanForFormOpen] = useState(false)

  // Quick-add Category/Supplier inline
  const [newCatName, setNewCatName] = useState('')
  const [showNewCat, setShowNewCat] = useState(false)
  const [newSupName, setNewSupName] = useState('')
  const [showNewSup, setShowNewSup] = useState(false)

  // Restock modal
  const [restockTarget, setRestockTarget] = useState<Product | null>(null)
  const [restockQty, setRestockQty] = useState(20)
  const [restockCost, setRestockCost] = useState(0)

  const emptyForm = (): ProductInput => ({
    sku: generateSKU(products.length),
    barcode: '',
    name: '',
    category_id: categories[0]?.id || '',
    supplier_id: suppliers[0]?.id || '',
    warehouse_id: warehouses[0]?.id || '',
    description: '',
    image_url: '',
    image_urls: [],
    qty_bought: 20,
    current_stock: 20,
    wholesale_price: 0,
    unit_price: 0,
    reorder_level: 5,
    channel: 'both',
    status: 'active',
  })

  const [form, setForm] = useState<ProductInput>(emptyForm)

  const handleBarcodeLookup = useCallback(
    (code: string) => {
      if (modalOpen) {
        setForm((prev) => ({ ...prev, barcode: code }))
        pushToast(`Barcode captured: ${code}`, 'info')
        return
      }
      const match = findProductByBarcode(code)
      if (match) {
        setViewing(match)
        pushToast(`Found ${match.name}`, 'info')
      } else {
        setGlobalSearch(code)
        pushToast(`No product found for barcode ${code}`, 'error')
      }
    },
    [modalOpen, findProductByBarcode, pushToast, setGlobalSearch]
  )

  useBarcodeWedge(handleBarcodeLookup, !scanForSearchOpen && !scanForFormOpen)

  useEffect(() => {
    if (isAdmin && searchParams.get('new') === '1') {
      openAddModal()
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
    const openId = searchParams.get('open')
    if (openId) {
      const target = products.find((p) => p.id === openId)
      if (target) {
        setViewing(target)
        searchParams.delete('open')
        setSearchParams(searchParams, { replace: true })
      }
    }
    const stockParam = searchParams.get('stock')
    if (stockParam && ['in', 'low', 'out'].includes(stockParam)) {
      setStockFilter(stockParam as 'in' | 'low' | 'out')
      setShowFilters(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isAdmin, products])

  const openAddModal = () => {
    if (!isAdmin) return
    setEditing(null)
    setUrlInput('')
    setForm(emptyForm())
    setModalOpen(true)
  }

  const openEditModal = (p: Product) => {
    if (!isAdmin) {
      setViewing(p)
      return
    }
    const imgs = p.image_urls?.length ? p.image_urls : p.image_url ? [p.image_url] : []
    setEditing(p)
    setUrlInput('')
    setForm({
      sku: p.sku,
      barcode: p.barcode || '',
      name: p.name,
      category_id: p.category_id,
      supplier_id: p.supplier_id,
      warehouse_id: p.warehouse_id,
      description: p.description,
      image_url: imgs[0] || '',
      image_urls: imgs,
      qty_bought: p.qty_bought,
      current_stock: p.current_stock,
      wholesale_price: p.wholesale_price,
      unit_price: p.unit_price,
      reorder_level: p.reorder_level,
      channel: p.channel,
      status: p.status,
    })
    setModalOpen(true)
  }

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    return products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.barcode || ''} ${getCategoryName(p.category_id)} ${getSupplierName(p.supplier_id)}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false
      if (supplierFilter !== 'all' && p.supplier_id !== supplierFilter) return false
      if (channelFilter !== 'all' && p.channel !== channelFilter) return false
      if (stockFilter !== 'all' && getStockLevel(p) !== stockFilter) return false
      return true
    })
  }, [products, globalSearch, categoryFilter, supplierFilter, channelFilter, stockFilter, getCategoryName, getSupplierName])

  const allSelected = filtered.length > 0 && filtered.every((p) => selectedIds.includes(p.id))

  const toggleAll = () => {
    if (allSelected) setSelectedIds([])
    else setSelectedIds(filtered.map((p) => p.id))
  }

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleMultiImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setUploadingImg(true)
    try {
      const uploaded: string[] = []
      for (const file of files) {
        const url = await uploadProductImage(file)
        uploaded.push(url)
      }
      setForm((prev) => {
        const next = [...prev.image_urls, ...uploaded]
        return { ...prev, image_urls: next, image_url: next[0] || '' }
      })
    } finally {
      setUploadingImg(false)
      e.target.value = ''
    }
  }

  const handleAddImageUrl = () => {
    const trimmed = urlInput.trim()
    if (!trimmed) return
    setForm((prev) => {
      const next = [...prev.image_urls, trimmed]
      return { ...prev, image_urls: next, image_url: next[0] || '' }
    })
    setUrlInput('')
  }

  const handleRemoveImage = (idx: number) => {
    setForm((prev) => {
      const next = prev.image_urls.filter((_, i) => i !== idx)
      return { ...prev, image_urls: next, image_url: next[0] || '' }
    })
  }

  const handleSetPrimaryImage = (idx: number) => {
    setForm((prev) => {
      const item = prev.image_urls[idx]
      if (!item) return prev
      const next = [item, ...prev.image_urls.filter((_, i) => i !== idx)]
      return { ...prev, image_urls: next, image_url: next[0] }
    })
  }

  const generateBarcode = () => {
    const rand = Math.floor(100000000 + Math.random() * 899999999)
    setForm((prev) => ({ ...prev, barcode: `615${rand}` }))
  }

  const handleQuickAddCategory = async () => {
    if (!newCatName.trim()) return
    const created = await addCategory(newCatName.trim(), '')
    if (created) {
      setForm((prev) => ({ ...prev, category_id: created.id }))
      setNewCatName('')
      setShowNewCat(false)
    }
  }

  const handleQuickAddSupplier = async () => {
    if (!newSupName.trim()) return
    const created = await addSupplier({
      name: newSupName.trim(),
      contact_person: '',
      phone: '',
      email: '',
      address: '',
      lead_time_days: 5,
    })
    if (created) {
      setForm((prev) => ({ ...prev, supplier_id: created.id }))
      setNewSupName('')
      setShowNewSup(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        image_url: form.image_urls[0] || '',
      }
      if (editing) {
        await updateProduct(editing.id, payload)
      } else {
        await addProduct({
          ...payload,
          current_stock: payload.qty_bought,
        })
      }
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const handleExport = (onlySelected = false) => {
    const source = onlySelected ? products.filter((p) => selectedIds.includes(p.id)) : filtered
    exportToCSV(
      'nur-inventory-products.csv',
      source.map((p) => ({
        SKU: p.sku,
        Barcode: p.barcode || '',
        Name: p.name,
        Category: getCategoryName(p.category_id),
        Supplier: getSupplierName(p.supplier_id),
        Location: getWarehouseName(p.warehouse_id),
        CurrentStock: p.current_stock,
        ...(isAdmin ? { QtyBought: p.qty_bought, WholesalePrice_NGN: p.wholesale_price } : {}),
        UnitPrice_NGN: p.unit_price,
        ReorderLevel: p.reorder_level,
        Channel: p.channel,
        Status: p.status,
      }))
    )
    setActionMenuOpen(false)
  }

  const handleBulkDelete = async () => {
    if (!isAdmin || !selectedIds.length) return
    await deleteProducts(selectedIds)
    setSelectedIds([])
    setActionMenuOpen(false)
  }

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAdmin || !restockTarget || restockQty <= 0) return
    await restockProduct(restockTarget.id, restockQty, restockCost || restockTarget.wholesale_price)
    setRestockTarget(null)
  }

  const unitProfit = (form.unit_price || 0) - (form.wholesale_price || 0)
  const marginPct = form.unit_price > 0 ? (unitProfit / form.unit_price) * 100 : 0
  const totalBatchCost = (form.qty_bought || 0) * (form.wholesale_price || 0)
  const expectedBatchProfit = (form.qty_bought || 0) * unitProfit

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Products &amp; Inventory</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            {filtered.length} of {products.length} products shown • Prices in NGN (₦)
            {!isAdmin && ' • Staff view'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScanForSearchOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f454e] bg-[#1a272c] px-3.5 py-2 text-xs font-medium text-emerald-400 transition hover:border-emerald-500/40"
          >
            <ScanBarcode className="h-3.5 w-3.5" /> Scan
          </button>

          <button
            type="button"
            onClick={() =>
              printProductsCatalog(
                selectedIds.length ? products.filter((p) => selectedIds.includes(p.id)) : filtered,
                getCategoryName,
                getWarehouseName,
                settings,
                isAdmin
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f454e] bg-[#1a272c] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40"
          >
            <Printer className="h-3.5 w-3.5" /> Print PDF
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setActionMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2f454e] bg-[#1a272c] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40"
            >
              Action {selectedIds.length > 0 && `(${selectedIds.length})`}
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
            {actionMenuOpen && (
              <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-[#2b3f47] bg-[#182328] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={() => handleExport(selectedIds.length > 0)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-[#24353c]"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-400" />
                  Export {selectedIds.length > 0 ? 'Selected' : 'Filtered'} CSV
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={handleBulkDelete}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete Selected
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition ${
              showFilters || stockFilter !== 'all' || categoryFilter !== 'all' || supplierFilter !== 'all'
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-[#2f454e] bg-[#1a272c] text-slate-200 hover:border-emerald-500/40'
            }`}
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] transition hover:bg-[#00b05e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add New
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      {showFilters && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#2b3f47] bg-[#182328] p-4 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500/60"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500/60"
          >
            <option value="all">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'all' | 'in' | 'low' | 'out')}
            className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500/60"
          >
            <option value="all">All Stock Levels</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as 'all' | SalesChannel)}
            className="rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500/60"
          >
            <option value="all">All Channels</option>
            <option value="both">Onsite + Online</option>
            <option value="onsite">Onsite Only</option>
            <option value="online">Online Only</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all')
              setSupplierFilter('all')
              setStockFilter('all')
              setChannelFilter('all')
              searchParams.delete('stock')
              setSearchParams(searchParams, { replace: true })
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2d424a] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#223238] hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset Filters
          </button>
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-[#2b3f47] bg-[#182328]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#344952]/85 text-xs font-semibold text-slate-200">
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-slate-500 bg-transparent accent-emerald-500"
                    aria-label="Select all products"
                  />
                </th>
                <th className="px-3 py-3.5">SKU / Barcode</th>
                <th className="px-3 py-3.5">Image</th>
                <th className="px-3 py-3.5 min-w-[210px]">Title</th>
                <th className="px-3 py-3.5">Category</th>
                <th className="px-3 py-3.5">QTY</th>
                <th className="px-3 py-3.5 min-w-[140px]">Warehouse</th>
                {isAdmin && <th className="px-3 py-3.5">Wholesale</th>}
                <th className="px-3 py-3.5">Unit Price</th>
                <th className="px-3 py-3.5 min-w-[120px]">Last Modified</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#23343b]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 12 : 11} className="px-6 py-12 text-center text-sm text-slate-400">
                    No products match your current search or filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const dt = formatDateTimeSplit(p.updated_at)
                  const level = getStockLevel(p)
                  const imgs = p.image_urls?.length ? p.image_urls : p.image_url ? [p.image_url] : []
                  return (
                    <tr key={p.id} className="transition hover:bg-[#1e2d33]">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleOne(p.id)}
                          className="h-4 w-4 rounded border-slate-500 bg-transparent accent-emerald-500"
                          aria-label={`Select ${p.name}`}
                        />
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-200 whitespace-nowrap">
                        <span className="block">{p.sku}</span>
                        {p.barcode && <span className="block text-[10px] text-slate-400">{p.barcode}</span>}
                      </td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setViewing(p)} title="View images">
                          <ProductThumb
                            src={imgs[0]}
                            alt={p.name}
                            className="h-10 w-10"
                            extraCount={imgs.length > 1 ? imgs.length - 1 : 0}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => setViewing(p)}
                          className="text-left font-medium text-emerald-400 hover:text-emerald-300 hover:underline leading-snug"
                        >
                          {p.name}
                        </button>
                        <p className="mt-0.5 text-[11px] text-slate-400 truncate max-w-[230px]">
                          {getSupplierName(p.supplier_id)}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-300 whitespace-nowrap">
                        {getCategoryName(p.category_id)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        <span
                          className={`text-sm font-semibold ${
                            level === 'out'
                              ? 'text-rose-400'
                              : level === 'low'
                                ? 'text-amber-300'
                                : 'text-white'
                          }`}
                        >
                          {p.current_stock}
                        </span>
                        <span className="block text-[10px] text-slate-500">min {p.reorder_level}</span>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-300">
                        <span className={p.channel === 'both' ? 'text-emerald-400 font-medium' : 'text-slate-300'}>
                          {getWarehouseName(p.warehouse_id)}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-3 py-3 text-xs tabular-nums text-slate-400 whitespace-nowrap">
                          {formatNGN(p.wholesale_price)}
                        </td>
                      )}
                      <td className="px-3 py-3 text-sm font-semibold tabular-nums text-white whitespace-nowrap">
                        {formatNGN(p.unit_price)}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-slate-400 whitespace-nowrap">
                        <span className="block text-slate-200">{dt.time}</span>
                        <span>{dt.date}</span>
                      </td>
                      <td className="px-3 py-3">
                        <StockStatusBadge currentStock={p.current_stock} reorderLevel={p.reorder_level} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewing(p)}
                            title="View product details"
                            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-[#2a3d45] hover:text-white"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setRestockTarget(p)
                                  setRestockQty(Math.max(10, p.reorder_level * 2))
                                  setRestockCost(p.wholesale_price)
                                }}
                                title="Restock product"
                                className="rounded-lg p-1.5 text-emerald-400 transition hover:bg-emerald-500/15"
                              >
                                <PackagePlus className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                title="Edit product"
                                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-[#2a3d45] hover:text-white"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            </>
                          )}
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

      {/* Product View Modal (Admin & Staff) */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name || ''}
        subtitle={viewing ? `${viewing.sku}${viewing.barcode ? ` • Barcode: ${viewing.barcode}` : ''}` : ''}
        maxWidthClass="max-w-2xl"
      >
        {viewing && (
          <div className="space-y-5">
            <ImageCarousel
              images={viewing.image_urls?.length ? viewing.image_urls : viewing.image_url ? [viewing.image_url] : []}
              alt={viewing.name}
              heightClass="h-64"
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs">
              <InfoCell label="Category" value={getCategoryName(viewing.category_id)} />
              <InfoCell label="Supplier" value={getSupplierName(viewing.supplier_id)} />
              <InfoCell label="Location" value={getWarehouseName(viewing.warehouse_id)} />
              <InfoCell label="Available Stock" value={`${viewing.current_stock} units`} highlight={viewing.current_stock <= viewing.reorder_level ? 'amber' : 'emerald'} />
              <InfoCell label="Re-order Level" value={`${viewing.reorder_level} units`} />
              <InfoCell label="Selling Unit Price" value={formatNGN(viewing.unit_price)} highlight="emerald" />
              {isAdmin && (
                <>
                  <InfoCell label="Wholesale Price" value={formatNGN(viewing.wholesale_price)} />
                  <InfoCell
                    label="Unit Profit"
                    value={formatNGN(viewing.unit_price - viewing.wholesale_price)}
                    highlight="emerald"
                  />
                  <InfoCell label="Total Qty Bought" value={`${viewing.qty_bought} units`} />
                </>
              )}
            </div>

            {viewing.description && (
              <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-3.5 text-xs text-slate-300 leading-relaxed">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Description</p>
                {viewing.description}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#25363d] pt-4">
              <button
                type="button"
                onClick={() =>
                  printProductDocument(
                    viewing,
                    {
                      category: getCategoryName(viewing.category_id),
                      supplier: getSupplierName(viewing.supplier_id),
                      warehouse: getWarehouseName(viewing.warehouse_id),
                    },
                    settings,
                    isAdmin
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f454e] bg-[#1d2a30] px-4 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40"
              >
                <Printer className="h-3.5 w-3.5" /> Print Product Sheet
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    const p = viewing
                    setViewing(null)
                    openEditModal(p)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit Product
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Product Modal (Admin Only) */}
      {isAdmin && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? `Edit Product — ${editing.sku}` : 'Add New Product'}
          subtitle="Upload multiple product images and scan or generate a barcode."
          maxWidthClass="max-w-3xl"
        >
          <form onSubmit={handleSave} className="space-y-5">
            {/* Multi-Image Gallery & Core Info */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-5">
              <div className="space-y-2.5 sm:col-span-2">
                <ImageCarousel
                  images={form.image_urls}
                  alt={form.name || 'Product'}
                  editable
                  heightClass="h-44"
                  onRemove={handleRemoveImage}
                  onSetPrimary={handleSetPrimaryImage}
                />
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#344c56] bg-[#131c20] px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-[#1d2a30]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingImg ? 'Uploading...' : 'Upload Image(s)'}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleMultiImagePick} />
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Paste image URL..."
                    className="min-w-0 flex-1 rounded-lg border border-[#2a3e46] bg-[#131c20] px-2.5 py-1.5 text-[11px] text-slate-200 placeholder-slate-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="rounded-lg bg-[#263a42] px-2.5 text-[11px] font-medium text-emerald-300 hover:bg-[#314b55]"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="space-y-3 sm:col-span-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Classic Leather Biker Jacket"
                    className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">SKU Code *</label>
                    <input
                      type="text"
                      required
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm font-mono text-white outline-none focus:border-emerald-500/70"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Sales Channel</label>
                    <select
                      value={form.channel}
                      onChange={(e) => setForm({ ...form, channel: e.target.value as SalesChannel })}
                      className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2 text-sm text-white outline-none focus:border-emerald-500/70"
                    >
                      <option value="both">Onsite &amp; Online</option>
                      <option value="onsite">Onsite Only</option>
                      <option value="online">Online Only</option>
                    </select>
                  </div>
                </div>

                {/* Barcode Input + Scan + Generate */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Barcode (EAN / UPC / Code128)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={form.barcode}
                      onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                      placeholder="Scan or enter barcode..."
                      className="min-w-0 flex-1 rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2 text-sm font-mono text-white outline-none focus:border-emerald-500/70"
                    />
                    <button
                      type="button"
                      onClick={() => setScanForFormOpen(true)}
                      title="Scan barcode with camera"
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <ScanBarcode className="h-4 w-4" /> Scan
                    </button>
                    <button
                      type="button"
                      onClick={generateBarcode}
                      title="Auto-generate barcode"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#2d424a] bg-[#1d2a30] px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Category, Supplier, Warehouse */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">Category *</label>
                  <button type="button" onClick={() => setShowNewCat((v) => !v)} className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300">
                    + New
                  </button>
                </div>
                {showNewCat ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Category name"
                      className="w-full rounded-lg border border-emerald-500/40 bg-[#131c20] px-2.5 py-2 text-xs text-white outline-none"
                    />
                    <button type="button" onClick={handleQuickAddCategory} className="rounded-lg bg-emerald-500 px-2.5 text-xs font-semibold text-[#062114]">
                      Add
                    </button>
                  </div>
                ) : (
                  <select
                    required
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">Supplier *</label>
                  <button type="button" onClick={() => setShowNewSup((v) => !v)} className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300">
                    + New
                  </button>
                </div>
                {showNewSup ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newSupName}
                      onChange={(e) => setNewSupName(e.target.value)}
                      placeholder="Supplier name"
                      className="w-full rounded-lg border border-emerald-500/40 bg-[#131c20] px-2.5 py-2 text-xs text-white outline-none"
                    />
                    <button type="button" onClick={handleQuickAddSupplier} className="rounded-lg bg-emerald-500 px-2.5 text-xs font-semibold text-[#062114]">
                      Add
                    </button>
                  </div>
                ) : (
                  <select
                    required
                    value={form.supplier_id}
                    onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                    className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
                  >
                    <option value="">Select supplier</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Location / Warehouse</label>
                <select
                  value={form.warehouse_id}
                  onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}
                  className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pricing & Qty */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Qty Bought *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.qty_bought}
                  onChange={(e) => setForm({ ...form, qty_bought: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Wholesale Price (₦) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.wholesale_price}
                  onChange={(e) => setForm({ ...form, wholesale_price: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Unit Price (₦) *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.unit_price}
                  onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Re-order Level *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.reorder_level}
                  onChange={(e) => setForm({ ...form, reorder_level: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
                />
              </div>
            </div>

            {editing && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Current Stock Available</label>
                  <input
                    type="number"
                    min={0}
                    value={form.current_stock}
                    onChange={(e) => setForm({ ...form, current_stock: Number(e.target.value) })}
                    className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Product Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
                    className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-slate-400">Unit Profit</p>
                <p className={`text-sm font-bold tabular-nums ${unitProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  {formatNGN(unitProfit)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Profit Margin</p>
                <p className={`text-sm font-bold tabular-nums ${marginPct >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                  {marginPct.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Total Batch Cost</p>
                <p className="text-sm font-bold tabular-nums text-white">{formatNGN(totalBatchCost)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Est. Batch Profit</p>
                <p className="text-sm font-bold tabular-nums text-emerald-300">{formatNGN(expectedBatchProfit)}</p>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short product description..."
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500/70"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#25363d] pt-4">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-[#2d424a] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-[#00c86b] px-5 py-2 text-xs font-semibold text-[#062114] transition hover:bg-[#00b05e] disabled:opacity-60">
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Restock Modal (Admin only) */}
      {isAdmin && (
        <Modal
          open={Boolean(restockTarget)}
          onClose={() => setRestockTarget(null)}
          title={`Restock — ${restockTarget?.name || ''}`}
          subtitle={`Current stock: ${restockTarget?.current_stock ?? 0} units`}
          maxWidthClass="max-w-md"
        >
          <form onSubmit={handleRestockSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Quantity Bought (Add Units)</label>
              <input
                type="number"
                min={1}
                required
                value={restockQty}
                onChange={(e) => setRestockQty(Number(e.target.value))}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Wholesale Price per Unit (₦)</label>
              <input
                type="number"
                min={0}
                value={restockCost}
                onChange={(e) => setRestockCost(Number(e.target.value))}
                className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] px-3.5 py-2.5 text-sm tabular-nums text-white outline-none focus:border-emerald-500/70"
              />
            </div>
            <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-3 text-xs text-slate-300 space-y-1">
              <div className="flex justify-between">
                <span>New available stock:</span>
                <span className="font-semibold text-emerald-300">{(restockTarget?.current_stock ?? 0) + (restockQty || 0)} units</span>
              </div>
              <div className="flex justify-between">
                <span>Total restock spend:</span>
                <span className="font-semibold text-white">{formatNGN((restockQty || 0) * (restockCost || 0))}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRestockTarget(null)} className="rounded-xl border border-[#2d424a] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]">
                Save Restock
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Barcode Scanners */}
      <BarcodeScannerModal
        open={scanForSearchOpen}
        onClose={() => setScanForSearchOpen(false)}
        title="Scan Barcode to Find Product"
        onDetected={(code) => handleBarcodeLookup(code)}
      />
      <BarcodeScannerModal
        open={scanForFormOpen}
        onClose={() => setScanForFormOpen(false)}
        title="Scan Product Barcode"
        onDetected={(code) => setForm((prev) => ({ ...prev, barcode: code }))}
      />
    </div>
  )
}

function InfoCell({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: 'emerald' | 'amber'
}) {
  const color =
    highlight === 'emerald'
      ? 'text-emerald-300'
      : highlight === 'amber'
        ? 'text-amber-300'
        : 'text-white'
  return (
    <div className="rounded-xl border border-[#2b3f47] bg-[#131c20] p-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-sm font-semibold ${color}`}>{value}</p>
    </div>
  )
}
