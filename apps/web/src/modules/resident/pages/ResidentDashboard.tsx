import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  QrCode, TrendingUp, ChevronRight, Plus, ArrowRight,
} from 'lucide-react'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import { invitationsApi } from '@/shared/api/invitations'
import { accessApi } from '@/shared/api/access'
import type { InvitationResponse } from '@/shared/types/invitation'
import type { AccessEventResponse } from '@/shared/types/access'
import { GlassCard } from '@/shared/components/GlassCard'

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } }
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } }

const AVATAR_COLORS = ['#2e5bff', '#009869', '#d97706', '#ba1a1a', '#7c3aed', '#0891b2']
function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % AVATAR_COLORS.length
  return AVATAR_COLORS[h]
}

const STATUS_CONFIG = {
  active:    { label: 'Activo',   chipClass: 'chip-success', dotColor: '#009869', avatarBg: '#1a1c2e' },
  expired:   { label: 'Expirado', chipClass: 'chip-neutral', dotColor: '#77767d', avatarBg: '#46464c' },
  revoked:   { label: 'Revocado', chipClass: 'chip-error',   dotColor: '#ba1a1a', avatarBg: '#ba1a1a' },
  exhausted: { label: 'Agotado',  chipClass: 'chip-warning', dotColor: '#d97706', avatarBg: '#92400e' },
}

const activityColors: Record<string, { bg: string; text: string }> = {
  entry:  { bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
  exit:   { bg: '#eceef0',               text: '#46464c' },
  denied: { bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  qr:     { bg: 'rgba(46,91,255,0.10)',  text: '#2e5bff' },
}

function formatAccessTime(validFrom: string): string {
  const d = new Date(validFrom)
  const now = new Date()
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1)
  let dayLabel: string
  if (d.toDateString() === now.toDateString()) dayLabel = 'Hoy'
  else if (d.toDateString() === yesterday.toDateString()) dayLabel = 'Ayer'
  else dayLabel = d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')
  const timeStr = d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
  return `${dayLabel.charAt(0).toUpperCase()}${dayLabel.slice(1)}, ${timeStr}`
}

export function ResidentDashboard() {
  const { user } = useAuthContext()
  const navigate = useNavigate()

  const [invitations, setInvitations] = useState<InvitationResponse[]>([])
  const [events, setEvents] = useState<AccessEventResponse[]>([])
  const [loadingInv, setLoadingInv] = useState(true)
  const [loadingEv, setLoadingEv] = useState(true)

  useEffect(() => {
    invitationsApi.list().then(setInvitations).finally(() => setLoadingInv(false))
    accessApi.listMyEvents({ limit: 8 }).then(setEvents).finally(() => setLoadingEv(false))
  }, [])

  const firstName = user?.full_name.split(' ')[0] ?? ''
  const today = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const activeVisitors = invitations.filter((i) => i.status === 'active').slice(0, 5)
  const recentEvents   = events.slice(0, 5)

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-8">

      {/* Hero greeting */}
      <motion.div variants={item}>
        <h1 className="text-[40px] sm:text-[48px] font-bold tracking-[-0.03em] text-[#010211] leading-[1.08]">
          ¡Bienvenido,<br className="sm:hidden" /> {firstName}!
        </h1>
        <p className="mt-2 text-[15px] text-[#77767d] font-medium tracking-tight capitalize">{today}</p>
      </motion.div>

      {/* Fila 1: CTA + Stats */}
      <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">

        {/* CTA dark card */}
        <motion.section variants={item}>
          <button
            onClick={() => navigate('/residente/nuevo-acceso')}
            className="group relative w-full rounded-[1.25rem] p-6 bg-[#1a1c2e] hover:bg-[#252842] transition-colors duration-200 cursor-pointer overflow-hidden text-left"
          >
            <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#2e5bff]/20 blur-[40px] pointer-events-none" />
            <div className="w-11 h-11 rounded-[0.875rem] bg-[#2e5bff]/20 flex items-center justify-center mb-5">
              <QrCode className="w-5 h-5 text-[#b8c3ff]" strokeWidth={1.5} />
            </div>
            <p className="font-bold text-[18px] text-white leading-tight mb-1">Nuevo Acceso</p>
            <p className="text-[13px] text-[#82849a] leading-snug">Genera un pase QR para tu visitante</p>
            <div className="mt-5 flex items-center gap-1.5 text-[12px] font-semibold text-[#b8c3ff] group-hover:gap-2.5 transition-all duration-200">
              Generar ahora <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
            </div>
          </button>
        </motion.section>

        {/* Stats card */}
        <motion.div variants={item}>
          <GlassCard className="p-6">
            <div className="flex items-start justify-between mb-1">
              <p className="text-[11px] font-semibold tracking-[0.07em] uppercase text-[#77767d]">
                Visitantes este mes
              </p>
              <div className="w-8 h-8 rounded-[0.625rem] bg-[rgba(46,91,255,0.10)] flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#2e5bff]" strokeWidth={1.5} />
              </div>
            </div>
            <p className="text-[52px] font-bold tracking-[-0.04em] text-[#2e5bff] leading-none mt-3">
              {loadingEv ? '—' : events.length}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[rgba(0,152,105,0.12)] text-[#009869] text-[11px] font-semibold">
              <QrCode className="w-3 h-3" strokeWidth={1.5} />
              Accesos registrados
            </div>
          </GlassCard>
        </motion.div>

      </div>

      {/* Fila 2: Accesos activos + Actividad reciente */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">

        {/* Accesos activos */}
        <motion.section variants={item}>
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-5">
              <p className="font-semibold text-[16px] text-[#010211]">Accesos activos</p>
              <button
                onClick={() => navigate('/residente/visitantes')}
                className="flex items-center gap-1 text-[12px] font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
              >
                Ver todos <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loadingInv ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : activeVisitors.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-[13px] text-[#77767d]">Sin visitantes activos</p>
              </div>
            ) : (
              <div className="divide-y divide-[#c7c5cd]/30">
                {activeVisitors.map((inv) => {
                  const name     = inv.visitor_name ?? 'Visitante'
                  const initials = name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
                  const cfg      = STATUS_CONFIG[inv.status]
                  const color    = avatarColor(name)
                  const timeLabel = formatAccessTime(inv.valid_from)
                  return (
                    <div
                      key={inv.id}
                      className="flex items-center gap-4 py-3.5 hover:bg-[#f7f9fb] -mx-2 px-2 rounded-2xl transition-colors cursor-pointer group"
                      onClick={() => navigate(`/residente/visitantes/${inv.id}`)}
                    >
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-[12px] font-bold text-white shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        {initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-[#010211] truncate">{name}</p>
                        <p className="text-[12px] text-[#77767d] truncate">{inv.reason}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${cfg.chipClass}`}>
                          {cfg.label}
                        </span>
                        <p className="text-[11px] text-[#77767d] mt-1">{timeLabel}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#c7c5cd] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                  )
                })}
              </div>
            )}

            <button
              onClick={() => navigate('/residente/nuevo-acceso')}
              className="w-full mt-4 h-11 rounded-2xl border border-dashed border-[#c7c5cd] text-[#46464c] hover:bg-[#eceef0]/70 hover:border-solid text-[13px] font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              Agregar visitante
            </button>
          </GlassCard>
        </motion.section>

        {/* Actividad reciente */}
        <motion.div variants={item}>
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-5">
              <p className="font-semibold text-[15px] text-[#010211]">Actividad reciente</p>
              <button
                onClick={() => navigate('/residente/historial')}
                className="flex items-center gap-1 text-[12px] font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
              >
                Ver más <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loadingEv ? (
              <div className="flex items-center justify-center py-6">
                <div className="w-5 h-5 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : recentEvents.length === 0 ? (
              <p className="text-[13px] text-[#77767d] text-center py-4">Sin actividad reciente</p>
            ) : (
              <div className="space-y-4">
                {recentEvents.map((ev) => {
                  const isEntry = ev.event_type === 'entry'
                  const isAuth  = ev.result === 'authorized'
                  const type    = !isAuth ? 'denied' : isEntry ? 'entry' : 'exit'
                  const dot     = activityColors[type].text
                  const label   = isAuth ? (isEntry ? 'Entrada registrada' : 'Salida registrada') : 'Acceso denegado'
                  const name    = ev.invitation?.visitor_name ?? 'Visitante desconocido'
                  const time    = new Date(ev.created_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
                  return (
                    <div key={ev.id} className="flex items-start gap-3">
                      <div className="mt-[5px] shrink-0">
                        <span className="block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: dot }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-[#010211] leading-tight">{label}</p>
                        <p className="text-[12px] text-[#77767d] mt-0.5 truncate">{name} · {time}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </GlassCard>
        </motion.div>

      </div>
    </motion.div>
  )
}
