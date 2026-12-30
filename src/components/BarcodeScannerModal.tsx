import React, { useEffect, useId, useRef, useState } from 'react'
import { Camera, Keyboard, AlertCircle, ImageUp, SwitchCamera } from 'lucide-react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { Modal } from './Modal'

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
]

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.value = 0.08
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.12)
  } catch {
    // ignore audio block
  }
}

export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
  title = 'Scan Barcode',
}: {
  open: boolean
  onClose: () => void
  onDetected: (code: string) => void
  title?: string
}) {
  const reactId = useId().replace(/[:]/g, '')
  const readerId = `nur-barcode-reader-${reactId}`

  const [error, setError] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([])
  const [selectedCameraId, setSelectedCameraId] = useState<string>('')
  const [photoScanning, setPhotoScanning] = useState(false)

  const scannerRef = useRef<Html5Qrcode | null>(null)
  const handledRef = useRef(false)
  const onDetectedRef = useRef(onDetected)
  const onCloseRef = useRef(onClose)
  onDetectedRef.current = onDetected
  onCloseRef.current = onClose

  // Load camera list once modal opens
  useEffect(() => {
    if (!open) {
      setCameras([])
      setSelectedCameraId('')
      setScanning(false)
      setError('')
      setManualCode('')
      return
    }
    let mounted = true
    Html5Qrcode.getCameras()
      .then((list) => {
        if (!mounted || !list.length) return
        setCameras(list.map((c) => ({ id: c.id, label: c.label || `Camera ${c.id.slice(0, 6)}` })))
        // Prefer back/environment camera when available
        const back = list.find((c) => /back|rear|environment/i.test(c.label))
        setSelectedCameraId((prev) => prev || (back ? back.id : list[0].id))
      })
      .catch(() => {
        // fallback to facingMode constraint below
      })
    return () => {
      mounted = false
    }
  }, [open])

  // Start / stop scanner cleanly (depends ONLY on open & selectedCameraId — never inline callbacks!)
  useEffect(() => {
    if (!open) return
    handledRef.current = false
    setError('')

    let active = true
    let started = false
    let localInstance: Html5Qrcode | null = null

    const stopInstance = async (inst: Html5Qrcode | null) => {
      if (!inst) return
      try {
        if (inst.isScanning) {
          await inst.stop()
        }
      } catch {
        // ignore stop race
      }
      try {
        inst.clear()
      } catch {
        // ignore clear race
      }
    }

    const timer = setTimeout(async () => {
      const container = document.getElementById(readerId)
      if (!active || !container) return

      try {
        localInstance = new Html5Qrcode(readerId, {
          formatsToSupport: SUPPORTED_FORMATS,
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
          verbose: false,
        })
        scannerRef.current = localInstance

        const cameraConfig = selectedCameraId
          ? selectedCameraId
          : { facingMode: 'environment' }

        await localInstance.start(
          cameraConfig,
          {
            fps: 15,
            qrbox: (viewfinderWidth, viewfinderHeight) => ({
              width: Math.max(220, Math.min(340, Math.floor(viewfinderWidth * 0.88))),
              height: Math.max(110, Math.min(180, Math.floor(viewfinderHeight * 0.55))),
            }),
            aspectRatio: 1.5,
            videoConstraints: {
              facingMode: 'environment',
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          },
          (decodedText) => {
            if (!active || handledRef.current) return
            const clean = decodedText.trim()
            if (!clean) return
            handledRef.current = true
            playBeep()
            onDetectedRef.current(clean)
            onCloseRef.current()
          },
          () => {
            // ignore per-frame misses
          }
        )
        started = true
        if (active) setScanning(true)
      } catch (err) {
        if (!active) return
        setScanning(false)
        setError(
          err instanceof Error
            ? `Camera unavailable (${err.message}). Try uploading a clear photo of the barcode, using a USB scanner, or typing it below.`
            : 'Camera access denied or unavailable. Upload a barcode photo or enter it manually.'
        )
      }
    }, 180)

    return () => {
      active = false
      clearTimeout(timer)
      const inst = localInstance || scannerRef.current
      scannerRef.current = null
      if (started || inst) {
        void stopInstance(inst)
      }
    }
  }, [open, selectedCameraId, readerId])

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoScanning(true)
    setError('')
    try {
      const tempId = `${readerId}-file`
      let tempEl = document.getElementById(tempId)
      if (!tempEl) {
        tempEl = document.createElement('div')
        tempEl.id = tempId
        tempEl.style.display = 'none'
        document.body.appendChild(tempEl)
      }
      const fileScanner = new Html5Qrcode(tempId, {
        formatsToSupport: SUPPORTED_FORMATS,
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        verbose: false,
      })
      const decoded = await fileScanner.scanFile(file, false)
      fileScanner.clear()
      tempEl.remove()
      if (decoded?.trim()) {
        playBeep()
        onDetectedRef.current(decoded.trim())
        onCloseRef.current()
      } else {
        setError('Could not detect a barcode in that image. Try a sharper, closer photo with good lighting.')
      }
    } catch {
      setError('Could not read a barcode from that photo. Ensure the bars are flat, crisp, and well-lit.')
    } finally {
      setPhotoScanning(false)
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualCode.trim()) return
    playBeep()
    onDetectedRef.current(manualCode.trim())
    onCloseRef.current()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Supports EAN-13, EAN-8, UPC, Code 128, Code 39 & QR codes."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Camera selector when multiple cameras exist */}
        {cameras.length > 1 && (
          <div className="flex items-center gap-2 text-xs">
            <SwitchCamera className="h-4 w-4 text-emerald-400 shrink-0" />
            <select
              value={selectedCameraId}
              onChange={(e) => {
                setScanning(false)
                setSelectedCameraId(e.target.value)
              }}
              className="flex-1 rounded-xl border border-[#2d424a] bg-[#131c20] px-3 py-1.5 text-xs text-white outline-none"
            >
              {cameras.map((cam) => (
                <option key={cam.id} value={cam.id}>{cam.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="relative overflow-hidden rounded-xl border border-[#2b3f47] bg-[#0e1518] min-h-[250px]">
          <div id={readerId} className="w-full" />
          {!scanning && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
              <Camera className="h-6 w-6 text-emerald-400 animate-pulse" />
              Starting HD camera scanner...
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>Hold barcode flat &amp; steady inside the box with good lighting.</span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2d424a] bg-[#1d2a30] px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-[#263840]">
            <ImageUp className="h-3.5 w-3.5" />
            {photoScanning ? 'Reading photo...' : 'Scan Photo'}
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Keyboard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Or scan / type barcode here..."
              className="w-full rounded-xl border border-[#2d424a] bg-[#131c20] py-2 pl-9 pr-3 text-sm font-mono text-white outline-none focus:border-emerald-500/70"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#00c86b] px-4 py-2 text-xs font-semibold text-[#062114] hover:bg-[#00b05e]"
          >
            Use
          </button>
        </form>
      </div>
    </Modal>
  )
}
