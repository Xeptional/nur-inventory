import { useState } from 'react'
import { Package } from 'lucide-react'

export function ProductThumb({
  src,
  alt,
  className = 'h-10 w-10',
  extraCount = 0,
}: {
  src?: string
  alt: string
  className?: string
  extraCount?: number
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="relative shrink-0 inline-flex">
      {!src || failed ? (
        <div
          className={`${className} flex shrink-0 items-center justify-center rounded-lg border border-[#2b3f47] bg-[#203036] text-slate-400`}
        >
          <Package className="h-4 w-4" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className={`${className} shrink-0 rounded-lg border border-[#2b3f47] bg-[#203036] object-cover`}
          loading="lazy"
        />
      )}
      {extraCount > 0 && (
        <span className="absolute -bottom-1 -right-1 rounded-md bg-[#00c86b] px-1 text-[9px] font-bold leading-tight text-[#062114] shadow">
          +{extraCount}
        </span>
      )}
    </div>
  )
}
