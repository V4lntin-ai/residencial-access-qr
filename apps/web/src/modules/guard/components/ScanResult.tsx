import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle2, XCircle, Clock, Ban, Layers, CalendarOff,
  HelpCircle, Car, Home, User, RefreshCw, QrCode,
} from 'lucide-react'
import type { ScanResponse, AccessResult } from '@/shared/types/access'
import { INVITATION_TYPE_LABELS } from '@/shared/types/access'
import { EventBadge } from './EventBadge'
import { GlassCard } from '@/shared/components/GlassCard'

const RESULT_ICON: Record<AccessResult, React.ElementType> = {
  authorized:      CheckCircle2,
  expired:         Clock,
  not_yet_valid:   Clock,
  revoked:         Ban,
  exhausted:       Layers,
  out_of_schedule: CalendarOff,
  not_found:       HelpCircle,
  invalid_token:   XCircle,
  denied:          XCircle,
}

const RESULT_COLORS: Record<AccessResult, { bg: string; text: string }> = {
  authorized:      { bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
  expired:         { bg: 'rgba(217,119,6,0.10)',  text: '#d97706' },
  not_yet_valid:   { bg: 'rgba(46,91,255,0.10)',  text: '#2e5bff' },
  revoked:         { bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  exhausted:       { bg: 'rgba(217,119,6,0.10)',  text: '#d97706' },
  out_of_schedule: { bg: 'rgba(124,58,237,0.10)', text: '#7c3aed' },
  not_found:       { bg: '#eceef0',               text: '#46464c' },
  invalid_token:   { bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  denied:          { bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
}

interface ScanResultProps {
  result: ScanResponse | null
  onScanAgain: () => void
}

export function ScanResult({ result, onScanAgain }: ScanResultProps) {
  return (
    <AnimatePresence>
      {result && (
        <motion.div
          key={result.event_id}
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="w-full space-y-3"
        >
          <ResultCard result={result} />

          <button
            onClick={onScanAgain}
            className="w-full h-12 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            Escanear otro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ResultCard({ result }: { result: ScanResponse }) {
  const cfg = RESULT_COLORS[result.result] ?? RESULT_COLORS.denied
  const Icon = RESULT_ICON[result.result] ?? XCircle

  const visitorName = result.invitation?.visitor_name ?? '—'
  const invType = result.invitation?.invitation_type
  const vehicle = result.invitation?.vehicle

  return (
    <GlassCard className="overflow-hidden">
      {/* Header con resultado */}
      <div className="px-5 py-4 flex items-center gap-4" style={{ backgroundColor: cfg.bg }}>
        <div
          className="w-12 h-12 rounded-[0.875rem] flex items-center justify-center shrink-0"
          style={{ backgroundColor: cfg.bg }}
        >
          <Icon className="w-7 h-7" style={{ color: cfg.text }} strokeWidth={1.8} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-tight" style={{ color: cfg.text }}>
            {result.result_message}
          </p>
          <p className="text-[12px] text-[#77767d] mt-0.5">
            {result.event_type === 'entry' ? 'Entrada' : 'Salida'} ·{' '}
            {new Date(result.scanned_at).toLocaleTimeString('es-MX', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
        <EventBadge result={result.result} className="shrink-0" />
      </div>

      {/* Cuerpo con detalles */}
      <div className="px-5 py-4 space-y-3 border-t border-[#c7c5cd]/30">
        <InfoRow icon={<User className="w-3.5 h-3.5" />} label="Visitante" value={visitorName} highlight />

        {invType && (
          <InfoRow icon={<QrCode className="w-3.5 h-3.5" />} label="Tipo" value={INVITATION_TYPE_LABELS[invType]} />
        )}

        {result.invitation?.reason && (
          <InfoRow icon={<QrCode className="w-3.5 h-3.5" />} label="Motivo" value={result.invitation.reason} />
        )}

        {result.resident && (
          <InfoRow
            icon={<Home className="w-3.5 h-3.5" />}
            label="Residente"
            value={`${result.resident.full_name} · ${result.resident.address}`}
          />
        )}

        {vehicle && (
          <InfoRow
            icon={<Car className="w-3.5 h-3.5" />}
            label="Vehículo"
            value={`${vehicle.brand} ${vehicle.model} ${vehicle.color} · ${vehicle.license_plate}`}
          />
        )}

        {result.invitation?.max_uses != null && (
          <InfoRow
            icon={<Layers className="w-3.5 h-3.5" />}
            label="Usos"
            value={`${result.invitation.use_count} / ${result.invitation.max_uses}`}
          />
        )}
      </div>
    </GlassCard>
  )
}

function InfoRow({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-[#77767d] mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="text-[12px] text-[#77767d]">{label}: </span>
        <span className={`text-[12px] ${highlight ? 'font-semibold text-[#010211]' : 'text-[#46464c]'}`}>
          {value}
        </span>
      </div>
    </div>
  )
}
