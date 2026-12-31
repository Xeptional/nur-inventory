import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Package, Star, Trash2 } from 'lucide-react'

interface ImageCarouselProps {
  images: string[]
  alt: string
  editable?: boolean
  onRemove?: (index: number) => void
  onSetPrimary?: (index: number) => void
  heightClass?: string
}

export function ImageCarousel({
  images,
  alt,
  editable = false,
  onRemove,
  onSetPrimary,
  heightClass = 'h-60',
}: ImageCarouselProps) {
  const [index, setIndex] = useState(0)
  const [failedMap, setFailedMap] = useState<Record<number, boolean>>({})

  useEffect(() => {
    if (index >= images.length) {
      setIndex(Math.max(0, images.length - 1))
    }
  }, [images.length, index])

  useEffect(() => {
    if (images.length <= 1) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + images.length) % images.length)
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % images.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [images.length])

  if (!images.length) {
    return (
      <div
        className={`${heightClass} flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#344c56] bg-[#131c20] text-slate-400`}
      >
        <Package className="h-8 w-8" />
        <span className="text-xs">No product images yet</span>
      </div>
    )
  }

  const prev = () => setIndex((i) => (i - 1 + images.length) % images.length)
  const next = () => setIndex((i) => (i + 1) % images.length)
  const currentUrl = images[index]

  return (
    <div className="space-y-2.5">
      <div className={`relative ${heightClass} w-full overflow-hidden rounded-xl border border-[#2b3f47] bg-[#131c20]`}>
        {failedMap[index] ? (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <Package className="h-8 w-8" />
          </div>
        ) : (
          <img
            src={currentUrl}
            alt={`${alt} ${index + 1}`}
            onError={() => setFailedMap((m) => ({ ...m, [index]: true }))}
            className="h-full w-full object-contain"
          />
        )}

        {/* Counter badge */}
        <span className="absolute left-2.5 top-2.5 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
          {index + 1} / {images.length}
        </span>

        {index === 0 && editable && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#00c86b] px-2 py-0.5 text-[10px] font-bold text-[#062114]">
            <Star className="h-3 w-3 fill-current" /> Primary
          </span>
        )}

        {/* Prev / Next arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous image"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next image"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Edit actions overlay */}
        {editable && (
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
            {index !== 0 && onSetPrimary && (
              <button
                type="button"
                onClick={() => {
                  onSetPrimary(index)
                  setIndex(0)
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur hover:bg-black/90"
              >
                <Star className="h-3 w-3" /> Set Primary
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(index)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur hover:bg-rose-600"
              >
                <Trash2 className="h-3 w-3" /> Remove
              </button>
            )}
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((url, i) => (
            <button
              key={`${url.slice(0, 40)}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === index
                  ? 'border-emerald-400 ring-2 ring-emerald-500/20'
                  : 'border-[#2b3f47] opacity-70 hover:opacity-100'
              }`}
            >
              <img src={url} alt={`Thumb ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
