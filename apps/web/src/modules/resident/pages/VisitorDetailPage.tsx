import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowLeft, Share2, Download, Edit2, Trash2, Copy, Calendar, Clock, Car, Loader2, Check,
} from 'lucide-react'
import { invitationsApi } from '@/shared/api/invitations'
import type { InvitationResponse } from '@/shared/types/invitation'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

const STATUS_CONFIG = {
  active:    { label: 'Activo',    chipClass: 'chip-success', dotColor: '#009869', avatarBg: '#1a1c2e' },
  expired:   { label: 'Expirado', chipClass: 'chip-neutral', dotColor: '#77767d', avatarBg: '#46464c' },
  revoked:   { label: 'Revocado', chipClass: 'chip-error',   dotColor: '#ba1a1a', avatarBg: '#ba1a1a' },
  exhausted: { label: 'Agotado',  chipClass: 'chip-warning', dotColor: '#d97706', avatarBg: '#92400e' },
}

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
  return from.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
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

export function VisitorDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [inv, setInv]       = useState<InvitationResponse | null>(null)
  const [qrToken, setQrToken] = useState<string | null>(null)
  const [loading, setLoading]   = useState(true)
  const [revoking, setRevoking] = useState(false)
  const [copied, setCopied]     = useState(false)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    if (!id) return
    const numId = Number(id)
    Promise.all([
      invitationsApi.get(numId),
      invitationsApi.getQR(numId).catch(() => null),
    ])
      .then(([invData, qrData]) => {
        setInv(invData)
        setQrToken(qrData?.qr_token ?? null)
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false))
  }, [id])

  async function revoke() {
    if (!inv) return
    setRevoking(true)
    try {
      const updated = await invitationsApi.revoke(inv.id)
      setInv(updated)
      setQrToken(null)
    } finally { setRevoking(false) }
  }

  async function handleShare() {
    if (!navigator.share || !inv) return
    try { await navigator.share({ title: `Invitación para ${inv.visitor_name ?? 'visitante'}`, text: 'Código QR de acceso residencial' }) }
    catch { /* cancelled */ }
  }

  function copyCode() {
    if (!qrToken) return
    navigator.clipboard.writeText(qrToken.slice(0, 12).toUpperCase())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-6 h-6 border-2 border-[#2e5bff] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (loadError || !inv) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-[16px] font-semibold text-[#010211] mb-2">Visitante no encontrado</p>
        <button
          onClick={() => navigate('/residente/visitantes')}
          className="text-[13px] text-[#2e5bff] font-semibold hover:underline"
        >
          Volver a la lista
        </button>
      </div>
    )
  }

  const cfg      = STATUS_CONFIG[inv.status]
  const name     = inv.visitor_name ?? 'Visitante'
  const initials = name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const shortCode = qrToken ? qrToken.slice(0, 12).toUpperCase() : null
  const isActive  = inv.status === 'active'
  const hasQr     = isActive && !!qrToken

  const details = [
    { icon: Calendar, label: 'Fecha de acceso', value: formatDateLabel(inv) },
    { icon: Clock,    label: 'Horario',          value: formatTimeLabel(inv) },
    ...(inv.vehicle ? [{ icon: Car, label: 'Vehículo', value: `${inv.vehicle.brand} ${inv.vehicle.color} · ${inv.vehicle.license_plate}` }] : []),
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center"
    >
      {/* Back */}
      <div className="w-full max-w-[480px] mb-5">
        <button
          onClick={() => navigate('/residente/visitantes')}
          className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#46464c] hover:text-[#010211] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          Volver a visitantes
        </button>
      </div>

      <GlassCard className="w-full max-w-[480px] p-6 sm:p-8">

        {/* Identity */}
        <div className="text-center mb-7">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-[22px] font-semibold text-white mx-auto mb-4"
            style={{ backgroundColor: cfg.avatarBg }}
          >
            {initials}
          </div>
          <p className="font-bold text-[22px] text-[#010211] leading-tight">{name}</p>
          <p className="text-[14px] text-[#77767d] mt-1">{inv.reason}</p>
          <span className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold mt-3', cfg.chipClass)}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dotColor }} />
            {cfg.label}
          </span>
        </div>

        {/* QR */}
        {hasQr ? (
          <div className="bg-white rounded-2xl p-6 text-center mb-6 border border-[#e0e3e5] shadow-[0_4px_20px_rgba(26,28,46,0.06)]">
            <QRCodeSVG value={qrToken!} size={180} level="H" includeMargin={false} className="mx-auto" />
            {shortCode && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <span className="font-mono text-[13px] text-[#46464c] tracking-widest bg-[#f2f4f6] px-3 py-1.5 rounded-xl">
                  {shortCode}
                </span>
                <button
                  onClick={copyCode}
                  className="w-8 h-8 rounded-xl bg-[#eceef0] hover:bg-[#e0e3e5] flex items-center justify-center transition-colors"
                  aria-label="Copiar código"
                >
                  {copied
                    ? <Check className="w-3.5 h-3.5 text-[#009869]" strokeWidth={2} />
                    : <Copy className="w-3.5 h-3.5 text-[#46464c]" strokeWidth={1.5} />}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[#f7f9fb] rounded-2xl p-6 text-center mb-6 border border-[#e0e3e5]">
            <p className="text-[13px] text-[#77767d] font-medium">Este código de acceso no está disponible</p>
          </div>
        )}

        {/* Details */}
        <div className="rounded-2xl overflow-hidden border border-[#c7c5cd]/50 mb-6">
          {details.map(({ icon: Icon, label, value }, i) => (
            <div
              key={label}
              className={`flex items-center gap-3 px-4 py-3.5 bg-[#f7f9fb] ${i < details.length - 1 ? 'border-b border-[#c7c5cd]/40' : ''}`}
            >
              <Icon className="w-4 h-4 text-[#77767d] shrink-0" strokeWidth={1.5} />
              <span className="flex-1 text-[13px] font-semibold text-[#77767d]">{label}</span>
              <span className="text-[13px] font-semibold text-[#010211] text-right max-w-[55%]">{value}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          {[
            { icon: Share2,   label: 'Compartir', action: handleShare },
            { icon: Download, label: 'Descargar', action: () => {}   },
            { icon: Edit2,    label: 'Editar',    action: () => {}   },
          ].map(({ icon: Icon, label, action }) => (
            <button
              key={label}
              onClick={action}
              className="h-14 rounded-xl border border-[#c7c5cd]/70 text-[#46464c] text-[12px] font-semibold hover:bg-[#eceef0] flex flex-col items-center justify-center gap-1 transition-colors"
            >
              <Icon className="w-4 h-4" strokeWidth={1.5} />
              {label}
            </button>
          ))}
        </div>

        {isActive && (
          <button
            onClick={revoke}
            disabled={revoking}
            className="w-full h-11 rounded-xl text-[#ba1a1a] hover:bg-[#ffdad6]/60 text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {revoking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" strokeWidth={1.5} />}
            Cancelar acceso
          </button>
        )}
      </GlassCard>
    </motion.div>
  )
}
