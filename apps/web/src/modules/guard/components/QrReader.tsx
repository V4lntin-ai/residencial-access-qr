import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Camera, CameraOff } from 'lucide-react'

interface QrReaderProps {
  onScan: (token: string) => void
  active: boolean
}

const READER_ID = 'qr-reader-container'

export function QrReader({ onScan, active }: QrReaderProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const [permissionError, setPermissionError] = useState(false)
  const [starting, setStarting] = useState(false)
  const didScan = useRef(false)

  useEffect(() => {
    if (!active) {
      stopScanner()
      return
    }

    didScan.current = false
    startScanner()

    return () => {
      stopScanner()
    }
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps

  async function startScanner() {
    setPermissionError(false)
    setStarting(true)
    try {
      const scanner = new Html5Qrcode(READER_ID, { verbose: false })
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 12, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (didScan.current) return
          didScan.current = true
          onScan(decodedText)
        },
        () => { /* ignore decode errors */ },
      )
    } catch {
      setPermissionError(true)
    } finally {
      setStarting(false)
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current
    if (!scanner) return
    try {
      if (scanner.isScanning) await scanner.stop()
      scanner.clear()
    } catch { /* ignore cleanup errors */ }
    scannerRef.current = null
  }

  return (
    <div className="relative w-full aspect-square max-w-sm mx-auto">
      {/* Contenedor nativo del scanner */}
      <div
        id={READER_ID}
        className="w-full h-full rounded-[1.5rem] overflow-hidden bg-[#0b0f1a]"
      />

      {/* Overlay de mira */}
      {active && !permissionError && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-56 h-56 relative">
            <span className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-[#2e5bff] rounded-tl-xl" />
            <span className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-[#2e5bff] rounded-tr-xl" />
            <span className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-[#2e5bff] rounded-bl-xl" />
            <span className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-[#2e5bff] rounded-br-xl" />
            {/* Línea de escaneo */}
            <span className="absolute inset-x-2 h-[2px] bg-[#2e5bff]/60 top-1/2 rounded-full animate-pulse" />
          </div>
        </div>
      )}

      {/* Estado: iniciando */}
      {starting && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-[1.5rem] gap-3">
          <div className="w-8 h-8 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
          <p className="text-[13px] text-[#82849a]">Activando cámara…</p>
        </div>
      )}

      {/* Estado: error de permisos */}
      {permissionError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b0f1a]/95 rounded-[1.5rem] gap-3 p-6">
          <CameraOff className="w-10 h-10 text-[#46464c]" strokeWidth={1.5} />
          <p className="text-[14px] text-white text-center font-semibold">
            Sin acceso a la cámara
          </p>
          <p className="text-[12px] text-[#77767d] text-center">
            Permite el acceso en la configuración de tu navegador e intenta de nuevo.
          </p>
        </div>
      )}

      {/* Estado: inactivo */}
      {!active && !permissionError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 rounded-[1.5rem] gap-2">
          <Camera className="w-10 h-10 text-[#46464c]" strokeWidth={1.5} />
          <p className="text-[13px] text-[#77767d]">Cámara en pausa</p>
        </div>
      )}
    </div>
  )
}
