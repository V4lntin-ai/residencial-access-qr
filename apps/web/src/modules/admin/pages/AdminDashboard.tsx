import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Activity, CheckCircle2, XCircle, QrCode,
  ArrowRight, ChevronRight, ShieldCheck,
} from 'lucide-react'
import { adminApi } from '@/shared/api/admin'
import { INVITATION_TYPE_LABELS } from '@/shared/types/access'
import type { StatsResponse } from '@/shared/types/admin'
import { StatCard } from '../components/StatCard'
import { SevenDayChart } from '../components/SevenDayChart'
import { GlassCard } from '@/shared/components/GlassCard'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'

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

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.07 } } }
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } }

export function AdminDashboard() {
  const navigate = useNavigate()
  const { user } = useAuthContext()
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.getStats().then(setStats).finally(() => setLoading(false))
  }, [])

  const firstName = user?.full_name.split(' ')[0] ?? 'Admin'
  const today = new Date().toLocaleDateString('es-MX', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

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

  const authRate = stats.events_today
    ? Math.round((stats.events_authorized_today / stats.events_today) * 100)
    : 0

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6 max-w-5xl">

      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1 capitalize">{today}</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211] leading-tight">
            ¡Hola, {firstName}!
          </h1>
          <p className="text-[14px] text-[#77767d] mt-0.5">Resumen del fraccionamiento hoy</p>
        </div>
      </motion.div>

      {/* Stat cards */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Eventos hoy"
          value={stats.events_today}
          icon={Activity}
          accent="#2e5bff"
          onClick={() => navigate('/admin/accesos')}
        />
        <StatCard
          label="Autorizados hoy"
          value={stats.events_authorized_today}
          icon={CheckCircle2}
          accent="#009869"
          sub={stats.events_today ? `${authRate}% del total` : undefined}
        />
        <StatCard
          label="Denegados hoy"
          value={stats.events_denied_today}
          icon={XCircle}
          accent="#ba1a1a"
        />
        <StatCard
          label="Invitaciones activas"
          value={stats.active_invitations}
          icon={QrCode}
          accent="#d97706"
          onClick={() => navigate('/admin/estadisticas')}
        />
      </motion.div>

      {/* 7-day chart */}
      <motion.div variants={item}>
        <GlassCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[14px] font-semibold text-[#010211]">Últimos 7 días</p>
              <p className="text-[12px] text-[#77767d] mt-0.5">
                {stats.events_last_7_days.reduce((a, d) => a + d.count, 0)} eventos en total
              </p>
            </div>
            <button
              onClick={() => navigate('/admin/estadisticas')}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
            >
              Ver detalle <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <SevenDayChart data={stats.events_last_7_days} />
        </GlassCard>
      </motion.div>

      {/* Breakdowns */}
      <motion.div variants={item} className="grid md:grid-cols-2 gap-4">
        <BreakdownCard
          title="Por resultado"
          items={stats.events_by_result.map((r) => ({
            label: r.label,
            count: r.count,
            color: RESULT_BAR_COLOR[r.result] ?? '#c7c5cd',
            total: stats.events_by_result.reduce((acc, x) => acc + x.count, 0),
          }))}
        />
        <BreakdownCard
          title="Por tipo de invitación"
          items={stats.events_by_type.map((t, i) => ({
            label: INVITATION_TYPE_LABELS[t.invitation_type],
            count: t.count,
            color: ['#2e5bff', '#009869', '#d97706', '#7c3aed', '#0891b2', '#ba1a1a'][i % 6],
            total: stats.events_by_type.reduce((acc, x) => acc + x.count, 0),
          }))}
        />
      </motion.div>

      {/* Quick links */}
      <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Monitor accesos', path: '/admin/accesos',      bg: '#efefff', iconBg: '#2e5bff' },
          { label: 'Usuarios',        path: '/admin/usuarios',     bg: '#f0fdf9', iconBg: '#009869' },
          { label: 'Domicilios',      path: '/admin/domicilios',   bg: '#fff8eb', iconBg: '#d97706' },
          { label: 'Estadísticas',    path: '/admin/estadisticas', bg: '#eceef0', iconBg: '#1a1c2e' },
        ].map((link) => (
          <button
            key={link.path}
            onClick={() => navigate(link.path)}
            className="group rounded-[1.5rem] p-4 text-left border border-[#c7c5cd]/40 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_36px_rgba(26,28,46,0.10)]"
            style={{ backgroundColor: link.bg }}
          >
            <p className="font-semibold text-[13px] text-[#010211] leading-tight mb-1">{link.label}</p>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#77767d] group-hover:text-[#2e5bff] transition-colors">
              Ir <ArrowRight className="w-3 h-3" strokeWidth={2} />
            </div>
          </button>
        ))}
      </motion.div>

      {/* Security banner */}
      <motion.div variants={item}>
        <div className="rounded-[1.5rem] p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[#1a1c2e] border border-[#82849a]/20">
          <div className="w-10 h-10 rounded-[0.75rem] bg-[#2e5bff]/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#b8c3ff]" strokeWidth={1.5} />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-[14px] text-white leading-tight">Sistema de control activo</p>
            <p className="text-[13px] text-[#82849a] mt-0.5">
              Todos los accesos son verificados en tiempo real. Los QR son únicos e intransferibles.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

function BreakdownCard({
  title,
  items,
}: {
  title: string
  items: { label: string; count: number; color: string; total: number }[]
}) {
  return (
    <GlassCard className="p-5">
      <p className="text-[14px] font-semibold text-[#010211] mb-4">{title}</p>
      {items.length === 0 ? (
        <p className="text-[13px] text-[#77767d]">Sin datos registrados</p>
      ) : (
        <div className="space-y-3.5">
          {items.slice(0, 6).map((item, i) => {
            const pct = item.total ? Math.round((item.count / item.total) * 100) : 0
            return (
              <div key={i}>
                <div className="flex items-center justify-between text-[12px] mb-1.5">
                  <span className="text-[#46464c] truncate mr-2">{item.label}</span>
                  <span className="text-[#77767d] shrink-0 font-mono">{item.count} · {pct}%</span>
                </div>
                <div className="h-1.5 bg-[#eceef0] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </GlassCard>
  )
}
