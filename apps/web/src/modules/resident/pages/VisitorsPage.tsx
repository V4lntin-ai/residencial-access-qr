import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, QrCode, Car, Clock, Calendar, Search, Filter, ChevronDown, Users } from 'lucide-react'
import { invitationsApi } from '@/shared/api/invitations'
import type { InvitationResponse, InvitationStatus } from '@/shared/types/invitation'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'
import { useNavigate } from 'react-router-dom'

type VisitorStatus = InvitationStatus

const STATUS_CONFIG: Record<VisitorStatus, { label: string; chipClass: string; dotColor: string; avatarBg: string }> = {
  active:    { label: 'Activo',    chipClass: 'chip-success', dotColor: '#009869', avatarBg: '#1a1c2e' },
  expired:   { label: 'Expirado', chipClass: 'chip-neutral', dotColor: '#77767d', avatarBg: '#46464c' },
  revoked:   { label: 'Revocado', chipClass: 'chip-error',   dotColor: '#ba1a1a', avatarBg: '#ba1a1a' },
  exhausted: { label: 'Agotado',  chipClass: 'chip-warning', dotColor: '#d97706', avatarBg: '#92400e' },
}

const FILTER_OPTIONS: { value: InvitationStatus | ''; label: string }[] = [
  { value: '',          label: 'Todos' },
  { value: 'active',    label: 'Activos' },
  { value: 'expired',   label: 'Expirados' },
  { value: 'revoked',   label: 'Revocados' },
  { value: 'exhausted', label: 'Agotados' },
]

function formatDateLabel(inv: InvitationResponse): string {
  const from  = new Date(inv.valid_from)
  const until = new Date(inv.valid_until)
  const sameDay = from.toDateString() === until.toDateString()

  if (inv.schedule_start && inv.schedule_end) {
    const d1 = from.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')
    const d2 = until.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')
    const range = sameDay ? d1 : `${d1}–${d2}`
    return range.charAt(0).toUpperCase() + range.slice(1)
  }
  return from.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

function formatTimeLabel(inv: InvitationResponse): string {
  if (inv.schedule_start && inv.schedule_end) {
    return `${inv.schedule_start.slice(0, 5)} – ${inv.schedule_end.slice(0, 5)}`
  }
  const from  = new Date(inv.valid_from)
  const until = new Date(inv.valid_until)
  const t1 = from.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
  const t2 = until.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
  return `${t1} – ${t2}`
}

export function VisitorsPage() {
  const navigate = useNavigate()
  const [invitations, setInvitations] = useState<InvitationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<InvitationStatus | ''>('')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => { load() }, [statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    setLoading(true)
    try { setInvitations(await invitationsApi.list(statusFilter || undefined)) }
    finally { setLoading(false) }
  }

  const filtered = invitations.filter((inv) => {
    const q = search.toLowerCase()
    return !q || (inv.visitor_name ?? '').toLowerCase().includes(q) || inv.reason.toLowerCase().includes(q)
  })

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Gestión</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Mis visitantes</h1>
          <p className="text-[14px] text-[#77767d] mt-0.5">Gestiona los accesos de tus visitantes registrados</p>
        </div>
        <button
          onClick={() => navigate('/residente/nuevo-acceso')}
          className="btn-primary-glow text-white font-semibold text-[13px] h-11 px-5 rounded-2xl flex items-center gap-2 shrink-0 border-0"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Nuevo visitante
        </button>
      </div>

      {/* Search + Filters */}
      <GlassCard className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
            <input
              placeholder="Buscar por nombre o tipo…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 h-11 rounded-2xl bg-[#f2f4f6] border border-[#c7c5cd]/60 text-[13px] text-[#191c1e] placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/10 transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              'h-11 px-4 rounded-2xl border font-semibold text-[13px] flex items-center gap-1.5 transition-colors',
              showFilters ? 'bg-[#1a1c2e] text-white border-transparent' : 'border-[#c7c5cd]/70 text-[#46464c] hover:bg-[#eceef0]',
            )}
          >
            <Filter className="w-4 h-4" strokeWidth={1.5} />
            Filtros
            <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', showFilters && 'rotate-180')} />
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-4 border-t border-[#c7c5cd]/40">
                <p className="text-[12px] font-semibold tracking-[0.05em] uppercase text-[#77767d] mb-3">Estado del acceso</p>
                <div className="flex flex-wrap gap-2">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setStatusFilter(opt.value)}
                      className={cn(
                        'px-4 py-2 rounded-2xl text-[13px] font-semibold transition-all',
                        statusFilter === opt.value
                          ? 'bg-[#1a1c2e] text-white shadow-[0_3px_10px_rgba(1,2,17,0.20)]'
                          : 'bg-[#eceef0] text-[#46464c] hover:bg-[#e0e3e5]',
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Count */}
      {!loading && (
        <p className="text-[12px] font-semibold tracking-[0.04em] text-[#77767d]">
          {filtered.length} {filtered.length === 1 ? 'visitante' : 'visitantes'} encontrados
        </p>
      )}

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#eceef0] flex items-center justify-center mx-auto mb-4">
            <Users className="w-6 h-6 text-[#77767d]" strokeWidth={1.5} />
          </div>
          <p className="font-semibold text-[15px] text-[#010211] mb-1">Sin visitantes</p>
          <p className="text-[13px] text-[#77767d] mb-4">
            {search ? 'Intenta con otros términos' : 'Aún no has registrado visitantes'}
          </p>
          {!search && (
            <button
              onClick={() => navigate('/residente/nuevo-acceso')}
              className="text-[13px] font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
            >
              Registrar primer visitante →
            </button>
          )}
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {filtered.map((inv, i) => (
            <motion.div
              key={inv.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <VisitorCard inv={inv} />
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  )
}

function VisitorCard({ inv }: { inv: InvitationResponse }) {
  const navigate = useNavigate()
  const name = inv.visitor_name ?? 'Visitante'
  const initials = name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const cfg = STATUS_CONFIG[inv.status]
  const dateLabel = formatDateLabel(inv)
  const timeLabel = formatTimeLabel(inv)

  return (
    <GlassCard
      className="p-4 sm:p-5 hover:-translate-y-0.5 hover:shadow-[0_16px_48px_rgba(26,28,46,0.13)] cursor-pointer transition-all duration-300"
      onClick={() => navigate(`/residente/visitantes/${inv.id}`)}
    >
      <div className="flex items-start gap-4">
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center text-[12px] font-semibold text-white shrink-0"
          style={{ backgroundColor: cfg.avatarBg }}
        >
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-[14px] text-[#010211]">{name}</p>
              <p className="text-[12px] text-[#77767d] mt-0.5">{inv.reason}</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${cfg.chipClass}`}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dotColor }} />
              {cfg.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5">
            <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
              <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
              {dateLabel}
            </div>
            <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
              <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
              {timeLabel}
            </div>
            {inv.vehicle && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
                <Car className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="truncate max-w-[160px]">
                  {inv.vehicle.brand} {inv.vehicle.color} · {inv.vehicle.license_plate}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="hidden sm:flex items-center shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); navigate(`/residente/visitantes/${inv.id}`) }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold border border-[#c7c5cd]/70 text-[#46464c] hover:border-[#2e5bff] hover:text-[#2e5bff] transition-all h-9"
          >
            <QrCode className="w-3.5 h-3.5" strokeWidth={1.5} />
            Ver QR
          </button>
        </div>
      </div>
    </GlassCard>
  )
}

