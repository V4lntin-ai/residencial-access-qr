import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LogIn, LogOut, AlertCircle, ScanLine } from 'lucide-react'
import { accessApi } from '@/shared/api/access'
import type { ScanResponse, AccessEventType } from '@/shared/types/access'
import { QrReader } from '../components/QrReader'
import { ScanResult } from '../components/ScanResult'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

type ScanState = 'scanning' | 'processing' | 'result' | 'error'

export function GuardScanner() {
  const [eventType, setEventType] = useState<AccessEventType>('entry')
  const [scanState, setScanState] = useState<ScanState>('scanning')
  const [scanResult, setScanResult] = useState<ScanResponse | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)

  async function handleScan(qrToken: string) {
    setScanState('processing')
    setApiError(null)

    try {
      const data = await accessApi.scan({ qr_token: qrToken, event_type: eventType })
      setScanResult(data)
      setScanState('result')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Error al conectar con el servidor. Intenta de nuevo.'
      setApiError(msg)
      setScanState('error')
    }
  }

  function handleScanAgain() {
    setScanResult(null)
    setApiError(null)
    setScanState('scanning')
  }

  const isCameraActive = scanState === 'scanning'

  return (
    <div className="p-4 space-y-4 max-w-md mx-auto">

      {/* Header de sección */}
      <div>
        <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Escáner</p>
        <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-[#010211]">Verificar acceso</h1>
        <p className="text-[13px] text-[#77767d] mt-0.5">Escanea el QR del visitante</p>
      </div>

      {/* Toggle entrada / salida */}
      <GlassCard className="p-1.5">
        <div className="flex gap-1.5">
          <ToggleButton
            active={eventType === 'entry'}
            onClick={() => setEventType('entry')}
            icon={<LogIn className="w-4 h-4" strokeWidth={1.5} />}
            label="Entrada"
            activeBg="rgba(0,152,105,0.10)"
            activeText="#009869"
          />
          <ToggleButton
            active={eventType === 'exit'}
            onClick={() => setEventType('exit')}
            icon={<LogOut className="w-4 h-4" strokeWidth={1.5} />}
            label="Salida"
            activeBg="rgba(46,91,255,0.10)"
            activeText="#2e5bff"
          />
        </div>
      </GlassCard>

      {/* Viewfinder */}
      <div className="space-y-3">
        <QrReader onScan={handleScan} active={isCameraActive} />

        {/* Instrucción / estado */}
        <AnimatePresence mode="wait">
          {isCameraActive && (
            <motion.div
              key="scanning"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#009869] animate-pulse" />
              <p className="text-[12px] font-semibold text-[#77767d]">
                Apunta la cámara al código QR del visitante
              </p>
            </motion.div>
          )}
          {scanState === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2"
            >
              <div className="w-4 h-4 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
              <p className="text-[12px] font-semibold text-[#77767d]">Validando acceso…</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Procesando — overlay card */}
      <AnimatePresence>
        {scanState === 'processing' && (
          <motion.div
            key="processing-card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            <GlassCard className="p-5 flex items-center justify-center gap-3">
              <div className="w-5 h-5 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
              <p className="text-[13px] font-semibold text-[#46464c]">Validando con el servidor…</p>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error de red */}
      <AnimatePresence>
        {scanState === 'error' && apiError && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <GlassCard className="p-4 flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'rgba(186,26,26,0.10)' }}
              >
                <AlertCircle className="w-4 h-4" style={{ color: '#ba1a1a' }} strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-[#ba1a1a]">Error de conexión</p>
                <p className="text-[12px] text-[#77767d] mt-0.5">{apiError}</p>
              </div>
            </GlassCard>
            <button
              onClick={handleScanAgain}
              className="w-full h-12 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors flex items-center justify-center gap-2"
            >
              <ScanLine className="w-4 h-4" strokeWidth={1.5} />
              Intentar de nuevo
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resultado */}
      <ScanResult result={scanResult} onScanAgain={handleScanAgain} />
    </div>
  )
}

function ToggleButton({
  active, onClick, icon, label, activeBg, activeText,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  activeBg: string
  activeText: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[1.125rem] text-[13px] font-semibold border transition-all duration-200',
        active ? 'border-transparent shadow-[0_2px_8px_rgba(26,28,46,0.08)]' : 'border-transparent text-[#77767d] hover:text-[#46464c]',
      )}
      style={active ? { backgroundColor: activeBg, color: activeText } : {}}
    >
      {icon}
      {label}
    </button>
  )
}
