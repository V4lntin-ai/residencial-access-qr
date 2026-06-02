import { cn } from '@/shared/lib/utils'
import type { AccessResult } from '@/shared/types/access'

const CONFIG: Record<AccessResult, { label: string; bg: string; text: string }> = {
  authorized:      { label: 'Autorizado',      bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
  expired:         { label: 'Expirado',        bg: 'rgba(217,119,6,0.10)',  text: '#d97706' },
  not_yet_valid:   { label: 'No vigente',      bg: 'rgba(46,91,255,0.10)',  text: '#2e5bff' },
  revoked:         { label: 'Revocado',        bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  exhausted:       { label: 'Agotado',         bg: 'rgba(217,119,6,0.10)',  text: '#d97706' },
  out_of_schedule: { label: 'Fuera de horario',bg: 'rgba(124,58,237,0.10)', text: '#7c3aed' },
  not_found:       { label: 'No encontrado',   bg: '#eceef0',               text: '#46464c' },
  invalid_token:   { label: 'QR inválido',     bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  denied:          { label: 'Denegado',        bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
}

interface EventBadgeProps {
  result: AccessResult
  className?: string
}

export function EventBadge({ result, className }: EventBadgeProps) {
  const { label, bg, text } = CONFIG[result] ?? CONFIG.denied
  return (
    <span
      className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0', className)}
      style={{ backgroundColor: bg, color: text }}
    >
      {label}
    </span>
  )
}
