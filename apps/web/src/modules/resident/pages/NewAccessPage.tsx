import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowLeft, ArrowRight, Check, Loader2, Car, AlertCircle,
  Calendar, User, Package, Briefcase, Zap, Wifi, Truck,
  Copy, Share2, Download, Plus,
} from 'lucide-react'
import { invitationsApi } from '@/shared/api/invitations'
import type { InvitationType, InvitationResponse } from '@/shared/types/invitation'
import { cn } from '@/shared/lib/utils'

/* ─── Types ──────────────────────────────────────────────────────────────── */
type VisitorType = 'unica' | 'frecuente' | 'entrega' | 'servicio' | null
type ServiceType = 'electricidad' | 'internet' | 'gas' | 'uber' | 'didi' | 'delivery' | 'otro' | null
type FreqMode    = 'diario' | 'semanal' | 'mensual' | null

const weekDays = [
  { id: 'lun', label: 'L',  name: 'Lunes'      },
  { id: 'mar', label: 'M',  name: 'Martes'     },
  { id: 'mie', label: 'Mi', name: 'Miércoles'  },
  { id: 'jue', label: 'J',  name: 'Jueves'     },
  { id: 'vie', label: 'V',  name: 'Viernes'    },
  { id: 'sab', label: 'S',  name: 'Sábado'     },
  { id: 'dom', label: 'D',  name: 'Domingo'    },
]

const visitorTypes = [
  { id: 'unica'     as VisitorType, label: 'Visita única',         description: 'Acceso por un solo día',        icon: Calendar,  accent: '#1a1c2e', invType: 'occasional'       as InvitationType },
  { id: 'frecuente' as VisitorType, label: 'Visitante frecuente',  description: 'Acceso recurrente programado',  icon: User,      accent: '#2e5bff', invType: 'frequent'         as InvitationType },
  { id: 'entrega'   as VisitorType, label: 'Entrega / Paquetería', description: 'Acceso rápido para entregas',   icon: Package,   accent: '#d97706', invType: 'delivery'         as InvitationType },
  { id: 'servicio'  as VisitorType, label: 'Servicio externo',     description: 'Electricidad, internet, gas…', icon: Briefcase, accent: '#009869', invType: 'external_service' as InvitationType },
]

const serviceTypes = [
  { id: 'electricidad' as ServiceType, label: 'Electricidad',   icon: Zap      },
  { id: 'internet'     as ServiceType, label: 'Internet/Cable', icon: Wifi     },
  { id: 'gas'          as ServiceType, label: 'Gas',            icon: Truck    },
  { id: 'uber'         as ServiceType, label: 'Uber/Taxi',      icon: Car      },
  { id: 'didi'         as ServiceType, label: 'DiDi',           icon: Car      },
  { id: 'delivery'     as ServiceType, label: 'Delivery',       icon: Package  },
  { id: 'otro'         as ServiceType, label: 'Otro',           icon: Briefcase},
]

/* ─── Form state ─────────────────────────────────────────────────────────── */
interface Form {
  visitor_name: string
  visitor_phone: string
  reason: string
  access_date: string
  time_from: string
  time_to: string
  has_vehicle: boolean
  v_brand: string; v_model: string; v_color: string; v_plate: string
  notes: string
}

function today() { return new Date().toISOString().split('T')[0] }

function emptyForm(): Form {
  return {
    visitor_name: '', visitor_phone: '', reason: '',
    access_date: today(), time_from: '09:00', time_to: '18:00',
    has_vehicle: false,
    v_brand: '', v_model: '', v_color: '', v_plate: '',
    notes: '',
  }
}

const inputCls =
  'w-full h-11 bg-[#f2f4f6] border border-[#c7c5cd]/60 rounded-2xl px-4 text-[13px] text-[#191c1e] ' +
  'placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/10 transition-all'

/* ─── Component ──────────────────────────────────────────────────────────── */
export function NewAccessPage() {
  const navigate = useNavigate()
  const [step, setStep]             = useState(1)
  const [visitorType, setVisitorType] = useState<VisitorType>(null)
  const [serviceType, setServiceType] = useState<ServiceType>(null)
  const [freqMode, setFreqMode]       = useState<FreqMode>(null)
  const [selectedDays, setSelectedDays] = useState<string[]>([])
  const [monthDays, setMonthDays]     = useState('')
  const [form, setForm]               = useState<Form>(emptyForm)
  const [submitting, setSubmitting]   = useState(false)
  const [error, setError]             = useState<string | null>(null)
  const [copied, setCopied]           = useState(false)
  const [result, setResult] = useState<{ inv: InvitationResponse; token: string } | null>(null)

  function set<K extends keyof Form>(key: K, val: Form[K]) {
    setForm((f) => ({ ...f, [key]: val }))
  }

  const isFrecuente = visitorType === 'frecuente'
  const isServicio  = visitorType === 'servicio'
  /* steps: frecuente = 4 (tipo→info→horario→confirm), servicio = 4 (tipo→subtipo→datos→confirm), otros = 3 */
  const totalSteps  = (isFrecuente || isServicio) ? 4 : 3
  const dataStep    = isServicio ? 3 : 2
  const scheduleStep = isFrecuente ? 3 : null
  const confirmStep = (isFrecuente || isServicio) ? 4 : 3

  function toggleDay(dayId: string) {
    setSelectedDays((prev) => prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId])
  }

  function canNext() {
    if (step === 1) return !!visitorType
    if (step === 2 && isServicio) return !!serviceType
    if (step === dataStep) {
      if (isFrecuente) return !!form.visitor_name.trim()
      return !!form.visitor_name.trim() && !!form.reason.trim() && !!form.access_date
    }
    if (scheduleStep && step === scheduleStep) {
      return !!form.access_date && !!freqMode
        && (freqMode !== 'semanal' || selectedDays.length > 0)
        && (freqMode !== 'mensual' || !!monthDays.trim())
    }
    return true
  }

  function next() { if (canNext()) setStep((s) => s + 1) }
  function prev() { setStep((s) => Math.max(1, s - 1)) }

  function reset() {
    setStep(1); setVisitorType(null); setServiceType(null)
    setFreqMode(null); setSelectedDays([]); setMonthDays('')
    setForm(emptyForm()); setResult(null); setError(null)
  }

  async function submit() {
    setSubmitting(true); setError(null)
    try {
      const typeDef = visitorTypes.find((t) => t.id === visitorType)!
      const validFrom  = `${form.access_date}T${form.time_from}:00`
      const validUntil = `${form.access_date}T${form.time_to}:00`
      const inv: InvitationResponse = await invitationsApi.create({
        invitation_type: typeDef.invType,
        visitor_name:    form.visitor_name.trim(),
        reason:          form.reason.trim(),
        valid_from:      validFrom,
        valid_until:     validUntil,
        schedule_start:  form.time_from + ':00',
        schedule_end:    form.time_to + ':00',
        notes: form.notes.trim() || undefined,
        ...(form.has_vehicle && form.v_plate.trim() ? {
          vehicle: {
            brand: form.v_brand.trim(), model: form.v_model.trim(),
            color: form.v_color.trim(), license_plate: form.v_plate.trim().toUpperCase(),
          },
        } : {}),
      })
      const qrData = await invitationsApi.getQR(inv.id)
      setResult({ inv, token: qrData.qr_token })
    } catch (err: unknown) {
      setError((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Error al generar el acceso')
    } finally {
      setSubmitting(false)
    }
  }

  function copyCode() {
    if (!result) return
    navigator.clipboard.writeText(result.token)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  /* ── QR success view ─────────────────────────────────────────────────── */
  if (result) {
    const typeDef = visitorTypes.find((t) => t.id === visitorType)
    const dateLabel = form.access_date
      ? new Date(form.access_date + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—'

    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="max-w-[520px] mx-auto">
        <div className="glass-high rounded-[1.5rem] p-8 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2, bounce: 0.4 }}
            className="w-16 h-16 mx-auto mb-5 rounded-full bg-[rgba(0,152,105,0.12)] flex items-center justify-center"
          >
            <Check className="w-8 h-8 text-[#009869]" strokeWidth={2} />
          </motion.div>

          <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-[#010211] mb-1">Código QR generado</h2>
          <p className="text-[14px] text-[#77767d] mb-7">Comparte este código con tu visitante para que pueda acceder</p>

          <div className="bg-white rounded-2xl p-6 inline-block mb-5 border border-[#e0e3e5] shadow-[0_4px_20px_rgba(26,28,46,0.06)]">
            <QRCodeSVG value={result.token} size={192} level="H" includeMargin={false} />
          </div>

          <div className="flex items-center justify-center gap-2 mb-7">
            <code className="px-4 py-2.5 bg-[#eceef0] rounded-2xl font-mono text-[14px] tracking-widest text-[#191c1e]">
              {result.token.slice(0, 14).toUpperCase()}
            </code>
            <button
              onClick={copyCode}
              className="w-10 h-10 rounded-xl border border-[#c7c5cd]/70 hover:bg-[#eceef0] flex items-center justify-center transition-colors"
            >
              {copied
                ? <Check className="w-4 h-4 text-[#009869]" strokeWidth={2} />
                : <Copy className="w-4 h-4 text-[#46464c]" strokeWidth={1.5} />}
            </button>
          </div>

          <div className="rounded-2xl overflow-hidden border border-[#c7c5cd]/50 mb-7 text-left">
            {[
              { label: 'Visitante', value: form.visitor_name },
              { label: 'Tipo',      value: typeDef?.label ?? '—' },
              { label: 'Fecha',     value: dateLabel },
              { label: 'Vigencia',  value: `${form.time_from} – ${form.time_to}` },
            ].map((row, i, arr) => (
              <div key={row.label} className={`flex items-center justify-between px-4 py-3 bg-[#f7f9fb] ${i < arr.length - 1 ? 'border-b border-[#c7c5cd]/40' : ''}`}>
                <span className="text-[12px] font-semibold tracking-[0.03em] text-[#77767d]">{row.label}</span>
                <span className="text-[13px] font-semibold text-[#010211]">{row.value}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { icon: Copy,     label: 'Copiar',    action: copyCode  },
              { icon: Share2,   label: 'Compartir', action: () => {}  },
              { icon: Download, label: 'Descargar', action: () => {}  },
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

          <div className="flex gap-3">
            <button
              onClick={reset}
              className="flex-1 h-11 rounded-2xl text-[#46464c] text-[13px] font-semibold hover:bg-[#eceef0] flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              Crear otro acceso
            </button>
            <button
              onClick={() => navigate('/residente')}
              className="flex-1 h-11 rounded-2xl btn-primary-glow text-white font-semibold text-[13px] border-0"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      </motion.div>
    )
  }

  /* ── Wizard ──────────────────────────────────────────────────────────── */
  const typeDef = visitorTypes.find((t) => t.id === visitorType)
  const dateLabel = form.access_date
    ? new Date(form.access_date + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—'

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="max-w-[680px] mx-auto">

      {/* Back */}
      <button
        onClick={() => navigate('/residente')}
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#77767d] hover:text-[#010211] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
        Volver al dashboard
      </button>

      {/* Title */}
      <div className="mb-7">
        <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Generación de pase</p>
        <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Nuevo acceso de visitante</h1>
        <p className="text-[14px] text-[#77767d] mt-0.5">Genera un código QR único para tu visitante</p>
      </div>

      {/* Progress stepper */}
      <div className="flex items-center w-full mb-7">
        {Array.from({ length: totalSteps * 2 - 1 }).map((_, i) => {
          if (i % 2 === 0) {
            const idx = i / 2
            return (
              <div
                key={`c-${idx}`}
                className={cn(
                  'shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all duration-300',
                  step > idx + 1  ? 'bg-[#009869] text-white shadow-[0_3px_12px_rgba(0,152,105,0.28)]'
                  : step === idx + 1 ? 'bg-[#1a1c2e] text-white shadow-[0_4px_14px_rgba(1,2,17,0.25)]'
                  :                    'bg-[#eceef0] text-[#77767d]',
                )}
              >
                {step > idx + 1 ? <Check className="w-4 h-4" strokeWidth={2.5} /> : idx + 1}
              </div>
            )
          }
          const idx = (i - 1) / 2
          return (
            <div
              key={`l-${idx}`}
              className={cn('flex-1 h-[2px] mx-2 rounded-full transition-colors duration-500', step > idx + 1 ? 'bg-[#009869]' : 'bg-[#e0e3e5]')}
            />
          )
        })}
      </div>

      {/* Card */}
      <div className="glass-card rounded-[1.5rem]">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.2 }}
            className="p-6 sm:p-8"
          >

            {/* Step 1 — Visitor type */}
            {step === 1 && (
              <>
                <p className="font-semibold text-[16px] text-[#010211] mb-1">Tipo de visitante</p>
                <p className="text-[13px] text-[#77767d] mb-6">Selecciona el tipo de acceso que necesitas generar</p>

                <div className="grid sm:grid-cols-2 gap-3">
                  {visitorTypes.map((type) => {
                    const selected = visitorType === type.id
                    return (
                      <button
                        key={type.id as string}
                        onClick={() => setVisitorType(type.id)}
                        className={cn(
                          'p-4 rounded-2xl border-2 text-left transition-all duration-200',
                          selected
                            ? 'border-[#1a1c2e] bg-[#f2f4f6] shadow-[0_4px_20px_rgba(26,28,46,0.10)]'
                            : 'border-[#c7c5cd]/60 hover:border-[#46464c]/40 hover:bg-[#f7f9fb]',
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-9 h-9 rounded-[0.625rem] flex items-center justify-center shrink-0"
                            style={{ backgroundColor: selected ? type.accent : '#eceef0' }}
                          >
                            <type.icon className="w-4 h-4" style={{ color: selected ? '#fff' : '#46464c' }} strokeWidth={1.5} />
                          </div>
                          <div>
                            <p className="font-semibold text-[13px] text-[#010211]">{type.label}</p>
                            <p className="text-[12px] text-[#77767d] mt-0.5">{type.description}</p>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {/* Step 2 (servicio only) — Service sub-type */}
            {step === 2 && visitorType === 'servicio' && (
              <>
                <p className="font-semibold text-[16px] text-[#010211] mb-1">Tipo de servicio</p>
                <p className="text-[13px] text-[#77767d] mb-6">Selecciona el servicio que realizará el visitante</p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {serviceTypes.map((s) => {
                    const sel = serviceType === s.id
                    return (
                      <button
                        key={s.id as string}
                        onClick={() => setServiceType(s.id)}
                        className={cn(
                          'p-4 rounded-2xl border-2 text-center transition-all duration-200',
                          sel
                            ? 'border-[#1a1c2e] bg-[#f2f4f6] shadow-[0_4px_20px_rgba(26,28,46,0.10)]'
                            : 'border-[#c7c5cd]/60 hover:border-[#46464c]/40 hover:bg-[#f7f9fb]',
                        )}
                      >
                        <div
                          className="w-9 h-9 rounded-[0.625rem] flex items-center justify-center mx-auto mb-2.5"
                          style={{ backgroundColor: sel ? '#1a1c2e' : '#eceef0' }}
                        >
                          <s.icon className="w-4 h-4" style={{ color: sel ? '#fff' : '#46464c' }} strokeWidth={1.5} />
                        </div>
                        <p className="text-[12px] font-semibold text-[#010211]">{s.label}</p>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {/* Data step */}
            {step === dataStep && (
              <div className="space-y-5">
                <div>
                  <p className="font-semibold text-[16px] text-[#010211] mb-1">Datos del visitante</p>
                  <p className="text-[13px] text-[#77767d]">Ingresa la información del visitante</p>
                </div>

                {isFrecuente ? (
                  /* Frecuente: stacked layout — name, phone, reason */
                  <>
                    <div className="space-y-1.5">
                      <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                        Nombre completo <span className="text-[#ba1a1a]">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                        <input
                          type="text"
                          value={form.visitor_name}
                          onChange={(e) => set('visitor_name', e.target.value)}
                          placeholder="María García"
                          className={cn(inputCls, 'pl-10')}
                          autoFocus
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Teléfono</label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                        <input
                          type="tel"
                          value={form.visitor_phone}
                          onChange={(e) => set('visitor_phone', e.target.value)}
                          placeholder="55 1234 5678"
                          className={cn(inputCls, 'pl-10')}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Motivo de visita</label>
                      <input
                        type="text"
                        value={form.reason}
                        onChange={(e) => set('reason', e.target.value)}
                        placeholder="Ej. Reparación de plomería"
                        className={inputCls}
                      />
                    </div>
                  </>
                ) : (
                  /* Otros: grid con fecha/hora */
                  <>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Nombre completo</label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            type="text"
                            value={form.visitor_name}
                            onChange={(e) => set('visitor_name', e.target.value)}
                            placeholder="María García"
                            className={cn(inputCls, 'pl-10')}
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Motivo de visita</label>
                        <input
                          type="text"
                          value={form.reason}
                          onChange={(e) => set('reason', e.target.value)}
                          placeholder="Servicio de limpieza"
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Fecha de acceso</label>
                        <div className="relative">
                          <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            type="date"
                            value={form.access_date}
                            min={today()}
                            onChange={(e) => set('access_date', e.target.value)}
                            className={cn(inputCls, 'pl-10')}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Horario permitido</label>
                        <div className="flex items-center gap-2">
                          <input type="time" value={form.time_from} onChange={(e) => set('time_from', e.target.value)} className={cn(inputCls, 'flex-1 px-3')} />
                          <span className="text-[12px] font-semibold text-[#77767d]">a</span>
                          <input type="time" value={form.time_to}   onChange={(e) => set('time_to', e.target.value)}   className={cn(inputCls, 'flex-1 px-3')} />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Vehicle toggle */}
                <div className="rounded-2xl bg-[#f2f4f6] border border-[#c7c5cd]/50 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-[0.625rem] bg-[#eceef0] flex items-center justify-center">
                        <Car className="w-4 h-4 text-[#46464c]" strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="font-semibold text-[13px] text-[#010211]">¿Ingresa con vehículo?</p>
                        <p className="text-[12px] text-[#77767d]">Registra los datos del automóvil</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => set('has_vehicle', !form.has_vehicle)}
                      aria-pressed={form.has_vehicle}
                      className={cn('w-12 h-[26px] rounded-full transition-colors duration-200 relative', form.has_vehicle ? 'bg-[#2e5bff]' : 'bg-[#c7c5cd]')}
                    >
                      <div className={cn('absolute top-[3px] w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200', form.has_vehicle ? 'translate-x-[26px]' : 'translate-x-[3px]')} />
                    </button>
                  </div>

                  <AnimatePresence>
                    {form.has_vehicle && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="grid sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[#c7c5cd]/40">
                          {[
                            { key: 'v_brand', label: 'Marca',  placeholder: 'Toyota'  },
                            { key: 'v_model', label: 'Modelo', placeholder: 'Corolla' },
                            { key: 'v_plate', label: 'Placas', placeholder: 'ABC-123' },
                            { key: 'v_color', label: 'Color',  placeholder: 'Blanco'  },
                          ].map((f) => (
                            <div key={f.key} className="space-y-1.5">
                              <label className="text-[12px] font-semibold tracking-[0.04em] text-[#46464c]">{f.label}</label>
                              <input
                                type="text"
                                value={form[f.key as keyof Form] as string}
                                onChange={(e) => set(f.key as keyof Form, (f.key === 'v_plate' ? e.target.value.toUpperCase() : e.target.value) as never)}
                                placeholder={f.placeholder}
                                className="h-10 w-full rounded-xl bg-white border border-[#c7c5cd]/60 px-3 text-[13px] text-[#191c1e] placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/10 transition-all"
                              />
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                    Notas adicionales <span className="font-normal text-[#77767d]">(opcional)</span>
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => set('notes', e.target.value)}
                    rows={3}
                    placeholder="Instrucciones especiales para la caseta de vigilancia…"
                    className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] border border-[#c7c5cd]/60 text-[13px] text-[#191c1e] placeholder:text-[#77767d] resize-none focus:outline-none focus:ring-2 focus:ring-[#2e5bff]/25 focus:border-[#2e5bff] transition-all"
                  />
                </div>
              </div>
            )}

            {/* Schedule step — frecuente only */}
            {scheduleStep && step === scheduleStep && (
              <div className="space-y-5">
                <div>
                  <p className="font-semibold text-[16px] text-[#010211] mb-1">Fecha y horario</p>
                  <p className="text-[13px] text-[#77767d]">Define cuándo será válido el acceso</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                    Fecha de inicio <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                    <input
                      type="date"
                      value={form.access_date}
                      min={today()}
                      onChange={(e) => set('access_date', e.target.value)}
                      className={cn(inputCls, 'pl-10')}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Hora de entrada</label>
                    <div className="relative">
                      <ArrowRight className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                      <input type="time" value={form.time_from} onChange={(e) => set('time_from', e.target.value)} className={cn(inputCls, 'pl-10')} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Hora de salida</label>
                    <div className="relative">
                      <ArrowRight className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d] rotate-180" strokeWidth={1.5} />
                      <input type="time" value={form.time_to} onChange={(e) => set('time_to', e.target.value)} className={cn(inputCls, 'pl-10')} />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                    Frecuencia de acceso <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {([
                      { id: 'diario'  as FreqMode, label: 'Diario',   desc: 'Lunes a Viernes'  },
                      { id: 'semanal' as FreqMode, label: 'Semanal',  desc: 'Días específicos' },
                      { id: 'mensual' as FreqMode, label: 'Mensual',  desc: 'Días del mes'     },
                    ]).map((m) => (
                      <button
                        key={m.id as string}
                        type="button"
                        onClick={() => { setFreqMode(m.id); setSelectedDays([]); setMonthDays('') }}
                        className={cn(
                          'p-3 rounded-2xl border-2 text-left transition-all duration-200',
                          freqMode === m.id
                            ? 'border-[#1a1c2e] bg-[#f2f4f6]'
                            : 'border-[#c7c5cd]/60 hover:border-[#46464c]/40',
                        )}
                      >
                        <p className="font-semibold text-[13px] text-[#010211]">{m.label}</p>
                        <p className="text-[11px] text-[#77767d] mt-0.5">{m.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <AnimatePresence>
                  {freqMode === 'semanal' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2.5 pt-1">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Días de acceso <span className="text-[#ba1a1a]">*</span>
                        </label>
                        <div className="flex gap-2 flex-wrap">
                          {weekDays.map((d) => {
                            const active = selectedDays.includes(d.id)
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => toggleDay(d.id)}
                                className={cn(
                                  'w-10 h-10 rounded-xl text-[13px] font-semibold transition-all duration-200',
                                  active
                                    ? 'bg-[#1a1c2e] text-white shadow-[0_3px_10px_rgba(1,2,17,0.25)]'
                                    : 'bg-[#eceef0] text-[#46464c] hover:bg-[#e0e3e5]',
                                )}
                              >
                                {d.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {freqMode === 'mensual' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-1.5 pt-1">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Días del mes <span className="text-[#ba1a1a]">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Ej. 1, 15 (separados por coma)"
                          value={monthDays}
                          onChange={(e) => setMonthDays(e.target.value)}
                          className={inputCls}
                        />
                        <p className="text-[11px] text-[#77767d]">Ingresa los días del mes en que se permitirá el acceso</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Confirmation step */}
            {step === confirmStep && (
              <div className="space-y-5">
                <div>
                  <p className="font-semibold text-[16px] text-[#010211] mb-1">Confirmar acceso</p>
                  <p className="text-[13px] text-[#77767d]">Revisa la información antes de generar el código QR</p>
                </div>

                <div className="rounded-2xl overflow-hidden border border-[#c7c5cd]/50">
                  {[
                    { label: 'Visitante', value: form.visitor_name },
                    { label: 'Tipo',      value: typeDef?.label ?? '—' },
                    ...(isFrecuente ? [
                      { label: 'Fecha inicio', value: dateLabel },
                      { label: 'Horario',       value: `${form.time_from} – ${form.time_to}` },
                      { label: 'Frecuencia',    value: freqMode === 'diario' ? 'Diario (Lun–Vie)' : freqMode === 'semanal' ? 'Semanal' : freqMode === 'mensual' ? 'Mensual' : '—' },
                      ...(freqMode === 'semanal' && selectedDays.length > 0
                        ? [{ label: 'Días', value: selectedDays.map((id) => weekDays.find((d) => d.id === id)?.name ?? id).join(', ') }]
                        : []),
                      ...(freqMode === 'mensual' && monthDays
                        ? [{ label: 'Días del mes', value: monthDays }]
                        : []),
                    ] : [
                      { label: 'Fecha',   value: dateLabel },
                      { label: 'Horario', value: `${form.time_from} – ${form.time_to}` },
                    ]),
                    ...(isServicio && serviceType ? [{ label: 'Servicio', value: serviceTypes.find((s) => s.id === serviceType)?.label ?? '—' }] : []),
                    ...(form.has_vehicle && form.v_plate ? [{ label: 'Vehículo', value: `${form.v_brand} ${form.v_model} · ${form.v_plate}` }] : []),
                  ].map((row, i, arr) => (
                    <div key={row.label} className={`flex items-center justify-between px-4 py-3 bg-[#f7f9fb] ${i < arr.length - 1 ? 'border-b border-[#c7c5cd]/40' : ''}`}>
                      <span className="text-[12px] font-semibold tracking-[0.03em] text-[#77767d]">{row.label}</span>
                      <span className="text-[13px] font-semibold text-[#010211]">{row.value}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-3 p-4 rounded-2xl bg-[rgba(217,119,6,0.08)] border border-[rgba(217,119,6,0.20)]">
                  <AlertCircle className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="font-semibold text-[13px] text-[#010211] mb-0.5">Importante</p>
                    <p className="text-[12px] text-[#77767d] leading-relaxed">
                      El código QR será válido únicamente en la fecha y horario especificados. Una vez generado, podrás compartirlo directamente con tu visitante.
                    </p>
                  </div>
                </div>

                {error && (
                  <div className="flex gap-2 p-3 bg-[rgba(186,26,26,0.08)] rounded-2xl border border-[rgba(186,26,26,0.20)]">
                    <AlertCircle className="w-4 h-4 text-[#ba1a1a] shrink-0 mt-0.5" strokeWidth={1.5} />
                    <p className="text-[12px] text-[#ba1a1a]">{error}</p>
                  </div>
                )}
              </div>
            )}

          </motion.div>
        </AnimatePresence>

        {/* Nav footer */}
        <div className="px-6 sm:px-8 py-5 border-t border-[#c7c5cd]/30 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              onClick={prev}
              className="flex items-center gap-2 h-11 px-5 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              Anterior
            </button>
          ) : <div />}

          {step < confirmStep ? (
            <button
              onClick={next}
              disabled={!canNext()}
              className={cn(
                'flex items-center gap-2 h-11 px-6 rounded-2xl font-semibold text-[13px] border-0 transition-all',
                canNext() ? 'btn-primary-glow text-white' : 'bg-[#eceef0] text-[#c7c5cd] cursor-not-allowed',
              )}
            >
              Siguiente
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={submitting}
              className="flex items-center gap-2 h-11 px-6 rounded-2xl btn-primary-glow text-white font-semibold text-[13px] border-0 disabled:opacity-60"
            >
              {submitting ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                  className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white"
                />
              ) : (
                <>Generar código QR <ArrowRight className="w-4 h-4" strokeWidth={2} /></>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  )
}
