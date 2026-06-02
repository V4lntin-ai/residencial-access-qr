import { useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import { Download, Share2, Edit2, X, Trash2 } from 'lucide-react'

interface QrModalProps {
  open: boolean
  onClose: () => void
  qrToken: string
  visitorName: string
  validUntil: string
  status?: string
  scheduleLabel?: string
  onRevoke?: () => void
}

const AVATAR_COLORS = ['#2e5bff', '#009869', '#d97706', '#ba1a1a', '#7c3aed', '#0891b2']
function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % AVATAR_COLORS.length
  return AVATAR_COLORS[h]
}

export function QrModal({
  open,
  onClose,
  qrToken,
  visitorName,
  validUntil,
  status = 'active',
  scheduleLabel,
  onRevoke,
}: QrModalProps) {
  const qrRef = useRef<HTMLDivElement>(null)

  function downloadSVG() {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    const xml = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([xml], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `qr-${visitorName.replace(/\s+/g, '-').toLowerCase()}.svg`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleShare() {
    if (!navigator.share) return
    try {
      await navigator.share({ title: `Invitación para ${visitorName}`, text: 'Código QR de acceso residencial' })
    } catch { /* cancelled */ }
  }

  const validDate = new Date(validUntil)
  const dateLabel = validDate.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
  const timeLabel = validDate.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })

  const initials = visitorName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const color = avatarColor(visitorName)

  const statusCfg =
    status === 'active'
      ? { label: 'Activo',   bg: 'rgba(0,152,105,0.12)',  text: '#009869' }
      : { label: 'Expirado', bg: 'rgba(119,118,125,0.12)', text: '#46464c' }

  const shortToken = qrToken.slice(0, 12).toUpperCase()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-[#010211]/25 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ type: 'spring', bounce: 0.18, duration: 0.4 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px]"
          >
            <div className="glass-high rounded-[1.5rem] relative overflow-hidden">
              {/* Close */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-[#eceef0] hover:bg-[#e0e3e5] flex items-center justify-center transition-colors z-10"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4 text-[#46464c]" strokeWidth={1.5} />
              </button>

              <div className="p-6 space-y-5">
                {/* Visitor header */}
                <div className="text-center pt-2">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-[18px] font-semibold text-white mx-auto mb-3"
                    style={{ backgroundColor: color }}
                  >
                    {initials}
                  </div>
                  <p className="font-semibold text-[18px] text-[#010211]">{visitorName}</p>
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold mt-2"
                    style={{ backgroundColor: statusCfg.bg, color: statusCfg.text }}
                  >
                    {statusCfg.label}
                  </span>
                </div>

                {/* QR */}
                <div className="flex flex-col items-center gap-3">
                  <div
                    ref={qrRef}
                    className="bg-white rounded-2xl p-5 border border-[#e0e3e5] shadow-[0_4px_20px_rgba(26,28,46,0.06)]"
                  >
                    <QRCodeSVG value={qrToken || 'placeholder'} size={160} level="H" includeMargin={false} />
                  </div>
                  <p className="font-mono text-[12px] text-[#46464c] tracking-widest">{shortToken}</p>
                </div>

                {/* Details */}
                <div className="rounded-2xl overflow-hidden border border-[#c7c5cd]/50">
                  {[
                    { label: 'Fecha de acceso', value: scheduleLabel ?? dateLabel },
                    { label: 'Horario',          value: timeLabel },
                  ].map((row, i, arr) => (
                    <div
                      key={row.label}
                      className={`flex items-center justify-between px-4 py-3 bg-[#f7f9fb] ${i < arr.length - 1 ? 'border-b border-[#c7c5cd]/40' : ''}`}
                    >
                      <span className="text-[12px] font-semibold text-[#77767d]">{row.label}</span>
                      <span className="text-[13px] font-semibold text-[#010211]">{row.value}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { icon: Share2,   label: 'Compartir', action: handleShare   },
                    { icon: Download, label: 'Descargar', action: downloadSVG   },
                    { icon: Edit2,    label: 'Editar',    action: () => {}      },
                  ].map(({ icon: Icon, label, action }) => (
                    <button
                      key={label}
                      onClick={action}
                      className="h-14 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] text-[12px] font-semibold hover:bg-[#eceef0] flex flex-col items-center justify-center gap-1 transition-colors"
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                      {label}
                    </button>
                  ))}
                </div>

                {/* Revoke */}
                {onRevoke && (
                  <button
                    onClick={() => { onRevoke(); onClose() }}
                    className="w-full flex items-center justify-center gap-2 text-[13px] font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/60 rounded-xl h-10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    Cancelar acceso
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
