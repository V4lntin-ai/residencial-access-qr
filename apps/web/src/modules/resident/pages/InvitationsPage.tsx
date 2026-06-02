import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, QrCode, Ban, Car, Loader2, ChevronDown, Search, Filter, Clock,
} from 'lucide-react'
import { invitationsApi } from '@/shared/api/invitations'
import { INVITATION_TYPE_LABELS } from '@/shared/types/access'
import type { InvitationResponse, InvitationStatus } from '@/shared/types/invitation'
import type { QRTokenResponse } from '@/shared/types/invitation'
import { InvitationWizard } from '../components/InvitationWizard'
import { QrModal } from '../components/QrModal'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

const STATUS_CONFIG: Record<InvitationStatus, { label: string; bg: string; text: string }> = {
  active:    { label: 'Activa',    bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
  expired:   { label: 'Expirada', bg: 'rgba(217,119,6,0.10)',  text: '#d97706' },
  revoked:   { label: 'Revocada', bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
  exhausted: { label: 'Agotada',  bg: '#eceef0',               text: '#46464c' },
}

const FILTER_OPTIONS: { value: InvitationStatus | ''; label: string }[] = [
  { value: '',          label: 'Todas' },
  { value: 'active',    label: 'Activas' },
  { value: 'expired',   label: 'Expiradas' },
  { value: 'revoked',   label: 'Revocadas' },
  { value: 'exhausted', label: 'Agotadas' },
]

interface QrState { open: boolean; token: string; visitorName: string; validUntil: string }

export function InvitationsPage() {
  const [invitations, setInvitations] = useState<InvitationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<InvitationStatus | ''>('')
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [qr, setQr] = useState<QrState>({ open: false, token: '', visitorName: '', validUntil: '' })
  const [loadingQR, setLoadingQR] = useState<number | null>(null)
  const [revoking, setRevoking] = useState<number | null>(null)

  useEffect(() => { load() }, [statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    setLoading(true)
    try {
      setInvitations(await invitationsApi.list(statusFilter || undefined))
    } finally {
      setLoading(false)
    }
  }

  async function showQR(inv: InvitationResponse) {
    setLoadingQR(inv.id)
    try {
      const qrData: QRTokenResponse = await invitationsApi.getQR(inv.id)
      setQr({ open: true, token: qrData.qr_token, visitorName: inv.visitor_name ?? 'Visitante', validUntil: inv.valid_until })
    } finally {
      setLoadingQR(null)
    }
  }

  async function revoke(id: number) {
    setRevoking(id)
    try {
      const updated = await invitationsApi.revoke(id)
      setInvitations((prev) => prev.map((inv) => (inv.id === id ? updated : inv)))
    } finally {
      setRevoking(null)
    }
  }

  function onCreated(inv: InvitationResponse) {
    setInvitations((prev) => [inv, ...prev])
    invitationsApi
      .getQR(inv.id)
      .then((qrData) =>
        setQr({ open: true, token: qrData.qr_token, visitorName: inv.visitor_name ?? 'Visitante', validUntil: inv.valid_until }),
      )
      .catch(() => {})
  }

  const filtered = invitations.filter((inv) => {
    const q = search.toLowerCase()
    return !q || (inv.visitor_name ?? '').toLowerCase().includes(q)
  })

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Accesos</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Mis invitaciones</h1>
          <p className="text-[14px] text-[#77767d] mt-0.5">Gestiona el acceso de tus visitantes</p>
        </div>
        <button
          onClick={() => setWizardOpen(true)}
          className="btn-primary-glow text-white font-semibold text-[13px] h-11 px-5 rounded-2xl flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Nueva invitación
        </button>
      </div>

      {/* Search + Filters */}
      <GlassCard className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
            <input
              placeholder="Buscar por nombre…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 h-11 rounded-2xl bg-[#f2f4f6] border border-[#c7c5cd]/60 text-[14px] text-[#191c1e] placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/15 transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="h-11 px-4 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] flex items-center gap-2 transition-colors"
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
                <p className="text-[12px] font-semibold tracking-[0.05em] uppercase text-[#77767d] mb-3">Estado</p>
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

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#eceef0] flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-6 h-6 text-[#77767d]" strokeWidth={1.5} />
          </div>
          <p className="font-semibold text-[15px] text-[#010211] mb-1">Sin invitaciones</p>
          <p className="text-[13px] text-[#77767d] mb-4">
            {search ? 'No hay resultados con esa búsqueda' : 'Aún no tienes invitaciones creadas'}
          </p>
          {!search && (
            <button
              onClick={() => setWizardOpen(true)}
              className="text-[13px] font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
            >
              Crear tu primera invitación →
            </button>
          )}
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((inv, i) => (
            <InvitationCard
              key={inv.id}
              inv={inv}
              index={i}
              loadingQR={loadingQR === inv.id}
              revoking={revoking === inv.id}
              onShowQR={() => showQR(inv)}
              onRevoke={() => revoke(inv.id)}
            />
          ))}
        </div>
      )}

      <InvitationWizard open={wizardOpen} onClose={() => setWizardOpen(false)} onCreated={onCreated} />

      <QrModal
        open={qr.open}
        onClose={() => setQr((q) => ({ ...q, open: false }))}
        qrToken={qr.token}
        visitorName={qr.visitorName}
        validUntil={qr.validUntil}
      />
    </motion.div>
  )
}

function InvitationCard({
  inv, index, loadingQR, revoking, onShowQR, onRevoke,
}: {
  inv: InvitationResponse
  index: number
  loadingQR: boolean
  revoking: boolean
  onShowQR: () => void
  onRevoke: () => void
}) {
  const cfg = STATUS_CONFIG[inv.status]
  const visitorName = inv.visitor_name ?? 'Visitante'

  const fmtDate = (s: string) =>
    new Date(s).toLocaleString('es-MX', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <GlassCard className="p-4">
        <div className="flex items-start gap-4">
          {/* Type icon */}
          <div
            className="w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0"
            style={{ backgroundColor: cfg.bg }}
          >
            <QrCode className="w-4 h-4" style={{ color: cfg.text }} strokeWidth={1.5} />
          </div>

          <div className="flex-1 min-w-0">
            {/* Top row */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-[13px] text-[#010211]">{visitorName}</p>
                <p className="text-[12px] text-[#77767d]">{INVITATION_TYPE_LABELS[inv.invitation_type]}</p>
              </div>
              <span
                className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
                style={{ backgroundColor: cfg.bg, color: cfg.text }}
              >
                {cfg.label}
              </span>
            </div>

            {/* Details */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
              <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                {fmtDate(inv.valid_from)} → {fmtDate(inv.valid_until)}
              </div>
              {inv.max_uses != null && (
                <span className="text-[11px] text-[#77767d]">{inv.use_count}/{inv.max_uses} usos</span>
              )}
              {inv.vehicle && (
                <div className="flex items-center gap-1.5 text-[12px] text-[#77767d]">
                  <Car className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {inv.vehicle.license_plate}
                </div>
              )}
            </div>

            {/* Actions */}
            {inv.status === 'active' && (
              <div className="flex gap-2 mt-3">
                <button
                  onClick={onShowQR}
                  disabled={loadingQR}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all disabled:opacity-50"
                  style={{ backgroundColor: 'rgba(46,91,255,0.10)', color: '#2e5bff' }}
                >
                  {loadingQR ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <QrCode className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  Ver QR
                </button>
                <button
                  onClick={onRevoke}
                  disabled={revoking}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold bg-[#eceef0] text-[#77767d] hover:bg-[rgba(186,26,26,0.10)] hover:text-[#ba1a1a] transition-all disabled:opacity-50"
                >
                  {revoking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  Revocar
                </button>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  )
}
