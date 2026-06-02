import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { adminApi } from '@/shared/api/admin'
import { INVITATION_TYPE_LABELS } from '@/shared/types/access'
import type { StatsResponse } from '@/shared/types/admin'
import { SevenDayChart } from '../components/SevenDayChart'
import { GlassCard } from '@/shared/components/GlassCard'

const RESULT_BAR_COLOR: Record<string, string> = {
  authorized:      '#009869',
  expired:         '#d97706',
  revoked:         '#ba1a1a',
  exhausted:       '#d97706',
  out_of_schedule: '#7c3aed',
  not_found:       '#c7c5cd',
  invalid_token:   '#ba1a1a',
  denied:          '#ba1a1a',
  not_yet_valid:   '#2e5bff',
}

const TYPE_COLORS = ['#2e5bff', '#009869', '#d97706', '#7c3aed', '#0891b2', '#ba1a1a', '#1a1c2e', '#46464c']

export function StatsPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.getStats().then(setStats).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!stats) {
    return (
      <GlassCard className="p-8 text-center max-w-sm mx-auto mt-12">
        <p className="text-[14px] text-[#77767d]">Error al cargar estadísticas.</p>
      </GlassCard>
    )
  }

  const totalResults = stats.events_by_result.reduce((acc, r) => acc + r.count, 0)
  const totalTypes   = stats.events_by_type.reduce((acc, r) => acc + r.count, 0)
  const authRate     = stats.events_today
    ? Math.round((stats.events_authorized_today / stats.events_today) * 100)
    : 0
  const total7d = stats.events_last_7_days.reduce((acc, d) => acc + d.count, 0)

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-3xl">

      {/* Header */}
      <div>
        <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Métricas</p>
        <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Estadísticas</h1>
        <p className="text-[14px] text-[#77767d] mt-0.5">Actividad del fraccionamiento</p>
      </div>

      {/* Resumen hoy */}
      <div className="grid grid-cols-3 gap-4">
        <SummaryPill
          label="Eventos hoy"
          value={stats.events_today}
          color="#010211"
          bg="rgba(46,91,255,0.08)"
        />
        <SummaryPill
          label="Autorizados"
          value={`${stats.events_authorized_today} (${authRate}%)`}
          color="#009869"
          bg="rgba(0,152,105,0.08)"
        />
        <SummaryPill
          label="Denegados"
          value={stats.events_denied_today}
          color="#ba1a1a"
          bg="rgba(186,26,26,0.08)"
        />
      </div>

      {/* 7 días */}
      <GlassCard className="p-5">
        <p className="text-[14px] font-semibold text-[#010211]">Tendencia — últimos 7 días</p>
        <p className="text-[12px] text-[#77767d] mt-0.5 mb-5">
          {total7d} evento{total7d !== 1 ? 's' : ''} en el periodo
        </p>
        <SevenDayChart data={stats.events_last_7_days} />
      </GlassCard>

      {/* Por resultado */}
      <GlassCard className="p-5">
        <p className="text-[14px] font-semibold text-[#010211]">Por resultado</p>
        <p className="text-[12px] text-[#77767d] mt-0.5 mb-5">Total acumulado: {totalResults}</p>
        <div className="space-y-4">
          {stats.events_by_result.length === 0 ? (
            <p className="text-[13px] text-[#77767d]">Sin datos registrados</p>
          ) : (
            stats.events_by_result.map((r) => {
              const pct = totalResults ? Math.round((r.count / totalResults) * 100) : 0
              const color = RESULT_BAR_COLOR[r.result] ?? '#c7c5cd'
              return (
                <div key={r.result}>
                  <div className="flex items-center justify-between text-[12px] mb-1.5">
                    <span className="text-[#46464c]">{r.label}</span>
                    <span className="font-mono text-[#77767d]">{r.count} · {pct}%</span>
                  </div>
                  <div className="h-2 bg-[#eceef0] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </GlassCard>

      {/* Por tipo de invitación */}
      <GlassCard className="p-5">
        <p className="text-[14px] font-semibold text-[#010211]">Por tipo de invitación</p>
        <p className="text-[12px] text-[#77767d] mt-0.5 mb-5">Total con invitación: {totalTypes}</p>
        <div className="space-y-4">
          {stats.events_by_type.length === 0 ? (
            <p className="text-[13px] text-[#77767d]">Sin datos registrados</p>
          ) : (
            stats.events_by_type.map((t, i) => {
              const pct = totalTypes ? Math.round((t.count / totalTypes) * 100) : 0
              const color = TYPE_COLORS[i % TYPE_COLORS.length]
              return (
                <div key={t.invitation_type}>
                  <div className="flex items-center justify-between text-[12px] mb-1.5">
                    <span className="text-[#46464c]">{INVITATION_TYPE_LABELS[t.invitation_type]}</span>
                    <span className="font-mono text-[#77767d]">{t.count} · {pct}%</span>
                  </div>
                  <div className="h-2 bg-[#eceef0] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              )
            })
          )}
        </div>
      </GlassCard>
    </motion.div>
  )
}

function SummaryPill({
  label, value, color, bg,
}: {
  label: string
  value: string | number
  color: string
  bg: string
}) {
  return (
    <GlassCard className="p-4 text-center">
      <div
        className="w-10 h-10 rounded-[0.75rem] flex items-center justify-center mx-auto mb-3"
        style={{ backgroundColor: bg }}
      />
      <p className="text-[22px] font-semibold tracking-[-0.02em] leading-none" style={{ color }}>{value}</p>
      <p className="text-[11px] font-semibold text-[#77767d] mt-1.5 uppercase tracking-[0.04em] leading-tight">{label}</p>
    </GlassCard>
  )
}
