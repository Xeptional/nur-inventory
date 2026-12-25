import type { Product } from '../types/inventory'

export function formatNGN(amount: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount || 0)
}

export function formatCompactNGN(amount: number): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}₦${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}₦${(abs / 1_000).toFixed(1)}K`
  return `${sign}₦${Math.round(abs).toLocaleString('en-NG')}`
}

export function formatDateTimeSplit(iso: string): { time: string; date: string } {
  const d = new Date(iso)
  const time = d.toLocaleTimeString('en-NG', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  const date = d.toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  return { time, date }
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-NG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function getStockLevel(product: Pick<Product, 'current_stock' | 'reorder_level'>): 'out' | 'low' | 'in' {
  if (product.current_stock <= 0) return 'out'
  if (product.current_stock <= product.reorder_level) return 'low'
  return 'in'
}

export function generateSKU(existingCount: number): string {
  const num = 1001 + existingCount + Math.floor(Math.random() * 50)
  return `NUR-${num}`
}

export function exportToCSV(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val)
    return `"${str.replace(/"/g, '""')}"`
  }
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
