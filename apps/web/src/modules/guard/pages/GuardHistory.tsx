import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LogIn, LogOut, Car, Clock, ChevronDown, Search, Filter, ClipboardList,
} from 'lucide-react'
import { accessApi } from '@/shared/api/access'
import type { AccessEventResponse, AccessResult, AccessEventType } from '@/shared/types/access'
import { INVITATION_TYPE_LABELS } from '@/shared/types/access'
import { EventBadge } from '../components/EventBadge'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

const RESULT_OPTIONS: { value: AccessResult | ''; label: string }[] = [
  { value: '',               label: 'Todos' },
  { value: 'authorized',    label: 'Autorizado' },
  { value: 'expired',       label: 'Expirado' },
  { value: 'revoked',       label: 'Revocado' },
  { value: 'exhausted',     label: 'Agotado' },
  { value: 'out_of_schedule', label: 'Fuera de horario' },
  { value: 'not_found',     label: 'No encontrado' },
  { value: 'invalid_token', label: 'QR inválido' },
]

const TYPE_OPTIONS: { value: AccessEventType | ''; label: string }[] = [
  { value: '',      label: 'Ambos' },
  { value: 'entry', label: 'Entradas' },
  { value: 'exit',  label: 'Salidas' },
]

const LIMIT = 30

export function GuardHistory() {
  const [events, setEvents] = useState<AccessEventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [resultFilter, setResultFilter] = useState<AccessResult | ''>('')
  const [typeFilter, setTypeFilter] = useState<AccessEventType | ''>('')
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    setOffset(0)
    setHasMore(true)
    load(0, true)
  }, [resultFilter, typeFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load(currentOffset: number, reset = false) {
    setLoading(true)
    try {
      const data = await accessApi.listMyEvents({
        limit: LIMIT,
        offset: currentOffset,
        result: resultFilter || undefined,
        event_type: typeFilter || undefined,
      })
      setEvents((prev) => (reset ? data : [...prev, ...data]))
      setHasMore(data.length === LIMIT)
    } finally {
      setLoading(false)
    }
  }

  function loadMore() {
    const next = offset + LIMIT
    setOffset(next)
    load(next)
  }

  const filtered = events.filter((ev) => {
    const q = search.toLowerCase()
    return !q || (ev.invitation?.visitor_name ?? '').toLowerCase().includes(q)
  })

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="p-4 space-y-5 max-w-md mx-auto">

      {/* Header */}
      <div>
        <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Registro</p>
        <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-[#010211]">Historial de accesos</h1>
        <p className="text-[13px] text-[#77767d] mt-0.5">Tus registros más recientes</p>
      </div>

      {/* Search + Filters */}
      <GlassCard className="p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
            <input
              placeholder="Buscar visitante…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 h-11 rounded-2xl bg-[#f2f4f6] border border-[#c7c5cd]/60 text-[13px] text-[#191c1e] placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/15 transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              'h-11 px-3.5 rounded-2xl border text-[#46464c] font-semibold text-[13px] flex items-center gap-1.5 transition-colors',
              showFilters
                ? 'bg-[#1a1c2e] text-white border-transparent'
                : 'border-[#c7c5cd]/70 hover:bg-[#eceef0]',
            )}
          >
            <Filter className="w-4 h-4" strokeWidth={1.5} />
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
              <div className="pt-4 mt-4 border-t border-[#c7c5cd]/40 space-y-4">
                {/* Resultado */}
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-2.5">Resultado</p>
                  <div className="flex flex-wrap gap-2">
                    {RESULT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setResultFilter(opt.value)}
                        className={cn(
                          'px-3 py-1.5 rounded-2xl text-[12px] font-semibold transition-all',
                          resultFilter === opt.value
                            ? 'bg-[#1a1c2e] text-white shadow-[0_3px_10px_rgba(1,2,17,0.20)]'
                            : 'bg-[#eceef0] text-[#46464c] hover:bg-[#e0e3e5]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tipo */}
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-2.5">Tipo</p>
                  <div className="flex gap-2">
                    {TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setTypeFilter(opt.value)}
                        className={cn(
                          'px-3 py-1.5 rounded-2xl text-[12px] font-semibold transition-all',
                          typeFilter === opt.value
                            ? 'bg-[#1a1c2e] text-white shadow-[0_3px_10px_rgba(1,2,17,0.20)]'
                            : 'bg-[#eceef0] text-[#46464c] hover:bg-[#e0e3e5]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* Lista */}
      {loading && events.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#eceef0] flex items-center justify-center mx-auto mb-4">
            <ClipboardList className="w-6 h-6 text-[#77767d]" strokeWidth={1.5} />
          </div>
          <p className="font-semibold text-[15px] text-[#010211] mb-1">Sin registros</p>
          <p className="text-[13px] text-[#77767d]">
            {search ? 'No hay resultados con esa búsqueda' : 'Sin registros con estos filtros'}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <EventCard event={event} />
            </motion.div>
          ))}

          {hasMore && (
            <div className="pt-2 text-center">
              <button
                onClick={loadMore}
                disabled={loading}
                className="h-11 px-6 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors flex items-center gap-2 mx-auto disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-[#46464c] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                    Cargar más
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

function EventCard({ event }: { event: AccessEventResponse }) {
  const time = new Date(event.created_at).toLocaleString('es-MX', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })

  const visitorName = event.invitation?.visitor_name
  const invType = event.invitation?.invitation_type
  const vehicle = event.invitation?.vehicle

  const isEntry = event.event_type === 'entry'
  const typeColors = isEntry
    ? { bg: 'rgba(0,152,105,0.10)', text: '#009869' }
    : { bg: 'rgba(46,91,255,0.10)', text: '#2e5bff' }

  return (
    <GlassCard className="p-4">
      <div className="flex items-start gap-3">
        {/* Tipo icon */}
        <div
          className="w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0"
          style={{ backgroundColor: typeColors.bg }}
        >
          {isEntry
            ? <LogIn className="w-4 h-4" style={{ color: typeColors.text }} strokeWidth={1.5} />
            : <LogOut className="w-4 h-4" style={{ color: typeColors.text }} strokeWidth={1.5} />
          }
        </div>

        <div className="flex-1 min-w-0">
          {/* Top row */}
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold text-[#010211] truncate">
              {visitorName ?? 'Visitante desconocido'}
            </p>
            <EventBadge result={event.result} />
          </div>

          {/* Secondary info */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            <div className="flex items-center gap-1 text-[12px] text-[#77767d]">
              <Clock className="w-3 h-3" strokeWidth={1.5} />
              {time}
            </div>
            {invType && (
              <span className="text-[12px] text-[#77767d]">{INVITATION_TYPE_LABELS[invType]}</span>
            )}
            {vehicle && (
              <span className="flex items-center gap-1 text-[12px] text-[#77767d]">
                <Car className="w-3 h-3" strokeWidth={1.5} />
                {vehicle.license_plate}
              </span>
            )}
          </div>

          {event.guard_notes && (
            <p className="text-[11px] text-[#77767d] italic mt-2 pt-2 border-t border-[#c7c5cd]/40">
              "{event.guard_notes}"
            </p>
          )}
        </div>
      </div>
    </GlassCard>
  )
}
