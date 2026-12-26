import React from 'react'

type BadgeTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate' | 'violet'

const TONE_MAP: Record<BadgeTone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30',
  rose: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30',
  sky: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30',
  violet: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30',
  slate: 'bg-slate-500/15 text-slate-300 ring-1 ring-slate-500/30',
}

export function StatusBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase ${TONE_MAP[tone]}`}
    >
      {label}
    </span>
  )
}

export function StockStatusBadge({
  currentStock,
  reorderLevel,
}: {
  currentStock: number
  reorderLevel: number
}): React.ReactElement {
  if (currentStock <= 0) return <StatusBadge label="Out of Stock" tone="rose" />
  if (currentStock <= reorderLevel) return <StatusBadge label="Low Stock" tone="amber" />
  return <StatusBadge label="In Stock" tone="emerald" />
}

export function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, BadgeTone> = {
    pending: 'amber',
    processing: 'sky',
    ready_to_ship: 'violet',
    completed: 'emerald',
    cancelled: 'slate',
    refunded: 'rose',
  }
  return <StatusBadge label={status.replace(/_/g, ' ')} tone={map[status] || 'slate'} />
}

export function ShipmentStatusBadge({ status }: { status: string }) {
  const map: Record<string, BadgeTone> = {
    pending_packing: 'amber',
    packed: 'violet',
    shipped: 'sky',
    out_for_delivery: 'emerald',
    delivered: 'emerald',
    returned: 'rose',
  }
  return <StatusBadge label={status.replace(/_/g, ' ')} tone={map[status] || 'slate'} />
}

export function ChannelBadge({ channel }: { channel: string }) {
  if (channel === 'online') return <StatusBadge label="Online" tone="sky" />
  if (channel === 'onsite') return <StatusBadge label="Onsite" tone="emerald" />
  return <StatusBadge label="Onsite + Online" tone="violet" />
}
