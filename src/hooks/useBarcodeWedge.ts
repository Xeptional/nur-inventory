import { useEffect, useRef } from 'react'

/**
 * Listens for rapid keystroke bursts ending with Enter from USB/Bluetooth
 * hardware barcode scanners (wedge mode).
 */
export function useBarcodeWedge(onScan: (code: string) => void, enabled = true) {
  const bufferRef = useRef('')
  const lastKeyTimeRef = useRef(0)
  const onScanRef = useRef(onScan)
  onScanRef.current = onScan

  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts and non-character keys except Enter
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const now = Date.now()
      const gap = now - lastKeyTimeRef.current
      lastKeyTimeRef.current = now

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim()
        bufferRef.current = ''
        if (code.length >= 4 && gap < 120) {
          // Looks like a real scanner burst, not normal Enter press
          e.preventDefault()
          onScanRef.current(code)
        }
        return
      }

      if (e.key.length === 1) {
        if (gap > 80) {
          bufferRef.current = e.key
        } else {
          bufferRef.current += e.key
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}
