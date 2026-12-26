import { useState } from 'react'
import { Package } from 'lucide-react'

export function ProductThumb({ src, alt, className = 'h-10 w-10' }: { src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className={`${className} flex shrink-0 items-center justify-center rounded-lg border border-[#2b3f47] bg-[#203036] text-slate-400`}
      >
        <Package className="h-4 w-4" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} shrink-0 rounded-lg border border-[#2b3f47] bg-[#203036] object-cover`}
      loading="lazy"
    />
  )
}
