import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Filter, ChevronDown, ArrowRight, ShieldCheck,
  QrCode, Clock, Download, Car, Calendar,
} from 'lucide-react'
import { accessApi } from '@/shared/api/access'
import type { AccessEventResponse } from '@/shared/types/access'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

type EventFilter = '' | 'entry' | 'exit' | 'denied'

const FILTER_OPTIONS: { value: EventFilter; label: string }[] = [
  { value: '',       label: 'Todos'     },
  { value: 'entry',  label: 'Entradas'  },
  { value: 'exit',   label: 'Salidas'   },
  { value: 'denied', label: 'Denegados' },
]

const typeConfig: Record<string, { label: string; bg: string; text: string; rotate?: boolean }> = {
  entry:        { label: 'Entrada',     bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
  exit:         { label: 'Salida',      bg: '#eceef0',               text: '#46464c', rotate: true },
  denied:       { label: 'Denegado',    bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  qr_generated: { label: 'QR Generado', bg: 'rgba(46,91,255,0.10)', text: '#2e5bff' },
}

function iconForType(type: string) {
  if (type === 'qr_generated') return QrCode
  if (type === 'denied')       return ShieldCheck
  return ArrowRight
}

const LIMIT = 30

function groupByDate(events: AccessEventResponse[]) {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const groups: [string, AccessEventResponse[]][] = []
  const map = new Map<string, AccessEventResponse[]>()

  for (const ev of events) {
    const d = new Date(ev.created_at)
    let label: string
    if (d.toDateString() === today.toDateString()) label = 'Hoy'
    else if (d.toDateString() === yesterday.toDateString()) label = 'Ayer'
    else label = d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })

    if (!map.has(label)) { map.set(label, []); groups.push([label, map.get(label)!]) }
    map.get(label)!.push(ev)
  }
  return groups
}

export function HistorialPage() {
  const [events, setEvents]           = useState<AccessEventResponse[]>([])
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState('')
  const [eventFilter, setEventFilter] = useState<EventFilter>('')
  const [showFilters, setShowFilters] = useState(false)
  const [offset, setOffset]           = useState(0)
  const [hasMore, setHasMore]         = useState(true)

  useEffect(() => {
    setOffset(0); setHasMore(true); load(0, true)
  }, [eventFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load(off: number, reset = false) {
    setLoading(true)
    try {
      const params: Parameters<typeof accessApi.listMyEvents>[0] = { limit: LIMIT, offset: off }
      if (eventFilter === 'entry' || eventFilter === 'exit') {
        params.event_type = eventFilter
      }
      const data = await accessApi.listMyEvents(params)
      setEvents((prev) => reset ? data : [...prev, ...data])
      setHasMore(data.length === LIMIT)
    } finally { setLoading(false) }
  }

  function loadMore() {
    const next = offset + LIMIT
    setOffset(next)
    load(next)
  }

  const filtered = events.filter((ev) => {
    const q = search.toLowerCase()
    const matchSearch = !q
      || (ev.invitation?.visitor_name ?? '').toLowerCase().includes(q)
      || (ev.invitation?.reason ?? '').toLowerCase().includes(q)
      || (ev.scanned_token ?? '').toLowerCase().includes(q)

    const isAuth = ev.result === 'authorized'
    const evType = !isAuth ? 'denied' : ev.event_type
    const matchFilter = !eventFilter || (eventFilter === 'denied' ? evType === 'denied' : true)

    return matchSearch && matchFilter
  })

  const todayEvs = events.filter((e) => new Date(e.created_at).toDateString() === new Date().toDateString())
  const entriesT = todayEvs.filter((e) => e.event_type === 'entry' && e.result === 'authorized').length
  const exitsT   = todayEvs.filter((e) => e.event_type === 'exit').length
  const deniedT  = todayEvs.filter((e) => e.result !== 'authorized').length
  const totalQR  = events.length

  const groups = groupByDate(filtered)

  const todayStats = [
    { label: 'Entradas hoy',      value: entriesT, bg: 'rgba(0,152,105,0.08)',  text: '#009869' },
    { label: 'Salidas hoy',       value: exitsT,   bg: '#eceef0',               text: '#46464c' },
    { label: 'Accesos denegados', value: deniedT,  bg: 'rgba(186,26,26,0.08)',  text: '#ba1a1a' },
    { label: 'QR generados',      value: totalQR,  bg: 'rgba(46,91,255,0.08)',  text: '#2e5bff' },
  ]

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Registro</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Historial de accesos</h1>
          <p className="text-[14px] text-[#77767d] mt-0.5">Entradas, salidas y eventos de seguridad</p>
        </div>
        <button className="flex items-center gap-2 h-11 px-4 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors shrink-0">
          <Download className="w-4 h-4" strokeWidth={1.5} />
          Exportar
        </button>
      </div>

      {/* Summary chips */}
      {!loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {todayStats.map((s) => (
            <GlassCard key={s.label} className="p-4">
              <p className="text-[28px] font-semibold tracking-[-0.02em] leading-none" style={{ color: s.text }}>{s.value}</p>
              <p className="text-[12px] font-semibold text-[#77767d] mt-1.5">{s.label}</p>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Search + Filters */}
      <GlassCard className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
            <input
              placeholder="Buscar por visitante o código…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 h-11 rounded-2xl bg-[#f2f4f6] border border-[#c7c5cd]/60 text-[13px] text-[#191c1e] placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/10 transition-all"
            />
          </div>
          <div className="flex gap-2">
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
            <button className="h-11 px-4 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors flex items-center gap-2">
              <Calendar className="w-4 h-4" strokeWidth={1.5} />
              Últimos 7 días
            </button>
          </div>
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
                <p className="text-[12px] font-semibold tracking-[0.05em] uppercase text-[#77767d] mb-3">Tipo de evento</p>
                <div className="flex flex-wrap gap-2">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setEventFilter(opt.value)}
                      className={cn(
                        'px-4 py-2 rounded-2xl text-[13px] font-semibold transition-all',
                        eventFilter === opt.value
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

      {/* List */}
      {loading && events.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : groups.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#eceef0] flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6 text-[#77767d]" strokeWidth={1.5} />
          </div>
          <p className="font-semibold text-[15px] text-[#010211] mb-1">Sin registros</p>
          <p className="text-[13px] text-[#77767d]">
            {search ? 'No hay registros con esos criterios' : 'Aún no hay actividad registrada'}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-7">
          {groups.map(([date, records]) => (
            <div key={date}>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px flex-1 bg-[#c7c5cd]/50" />
                <span className="text-[11px] font-semibold tracking-[0.07em] uppercase text-[#77767d] px-3 py-1 rounded-full bg-[#eceef0]">
                  {date}
                </span>
                <div className="h-px flex-1 bg-[#c7c5cd]/50" />
              </div>

              <div className="space-y-2.5">
                {records.map((ev, i) => (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <EventRow event={ev} />
                  </motion.div>
                ))}
              </div>
            </div>
          ))}

          {hasMore && (
            <div className="text-center pt-2">
              <button
                onClick={loadMore}
                disabled={loading}
                className="h-11 px-6 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors flex items-center gap-2 mx-auto disabled:opacity-50"
              >
                {loading
                  ? <div className="w-4 h-4 border-2 border-[#46464c] border-t-transparent rounded-full animate-spin" />
                  : <><ChevronDown className="w-4 h-4" strokeWidth={1.5} /> Cargar más registros</>}
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

function EventRow({ event }: { event: AccessEventResponse }) {
  const isAuth    = event.result === 'authorized'
  const type      = !isAuth ? 'denied' : event.event_type
  const cfg       = typeConfig[type] ?? typeConfig.denied
  const Icon      = iconForType(type)

  const name      = event.invitation?.visitor_name ?? 'Visitante desconocido'
  const reason    = event.invitation?.reason ?? event.result_message
  const time      = new Date(event.created_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
  const shortCode = event.scanned_token ? event.scanned_token.slice(0, 12).toUpperCase() : null

  return (
    <GlassCard className="p-4">
      <div className="flex items-start gap-4">
        <div
          className="w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0"
          style={{ backgroundColor: cfg.bg }}
        >
          <Icon
            className={cn('w-4 h-4', cfg.rotate && 'rotate-180')}
            style={{ color: cfg.text }}
            strokeWidth={1.5}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-[13px] text-[#010211]">{name}</p>
              <p className="text-[12px] text-[#77767d]">{reason}</p>
            </div>
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
              style={{ backgroundColor: cfg.bg, color: cfg.text }}
            >
              {cfg.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
            <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
              <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
              {time}
            </div>
            {shortCode && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#77767d] font-mono tracking-wide">
                <QrCode className="w-3.5 h-3.5" strokeWidth={1.5} />
                {shortCode}
              </div>
            )}
            {event.invitation?.vehicle && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
                <Car className="w-3.5 h-3.5" strokeWidth={1.5} />
                {event.invitation.vehicle.license_plate}
              </div>
            )}
          </div>
        </div>
      </div>
    </GlassCard>
  )
}
