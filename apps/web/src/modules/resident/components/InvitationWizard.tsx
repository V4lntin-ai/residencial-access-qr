import { useState, useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  X, ChevronLeft, ChevronRight, Check, Loader2,
  UserCheck, Users, Wrench, Package, Car, AlertTriangle, Home, RefreshCw,
} from 'lucide-react'
import type { InvitationType } from '@/shared/types/access'
import type { InvitationCreate, InvitationResponse } from '@/shared/types/invitation'
import type { VisitorResponse } from '@/shared/types/visitor'
import { invitationsApi } from '@/shared/api/invitations'
import { visitorsApi } from '@/shared/api/visitors'
import { cn } from '@/shared/lib/utils'

type Step = 1 | 2 | 3 | 4

const TYPE_DEFS: { type: InvitationType; icon: React.ElementType; label: string; desc: string }[] = [
  { type: 'occasional',       icon: UserCheck,    label: 'Visita ocasional',   desc: 'Visita única o esporádica' },
  { type: 'frequent',         icon: Users,         label: 'Frecuente',          desc: 'Viene regularmente' },
  { type: 'external_service', icon: Wrench,        label: 'Servicio externo',   desc: 'Técnicos, plomeros...' },
  { type: 'delivery',         icon: Package,       label: 'Paquetería',         desc: 'Amazon, DHL, FedEx...' },
  { type: 'transport',        icon: Car,           label: 'Transporte',         desc: 'Uber, DiDi, taxi...' },
  { type: 'emergency',        icon: AlertTriangle, label: 'Emergencia',         desc: 'Médico, bombero...' },
  { type: 'domestic',         icon: Home,          label: 'Emp. doméstico',     desc: 'Trabajadora del hogar...' },
  { type: 'recurring',        icon: RefreshCw,     label: 'Recurrente',         desc: 'Periódico con horario' },
]

const STEP_LABELS = ['Tipo de invitación', 'Visitante y fechas', 'Vehículo', 'Resumen']

const inputCls =
  'w-full bg-white/[0.05] border border-white/[0.08] text-white text-sm rounded-xl px-3 py-2.5 ' +
  'outline-none focus:border-blue-500/60 placeholder:text-slate-600 transition-colors'

function pad(d: Date) {
  const p = (n: number) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function makeDefaults() {
  const now = new Date()
  const until = new Date(now)
  until.setDate(until.getDate() + 1)
  until.setHours(23, 59)
  return { valid_from: pad(now), valid_until: pad(until) }
}

interface Form {
  invitation_type: InvitationType | ''
  visitorMode: 'catalog' | 'free'
  visitor_id: string
  visitor_name: string
  reason: string
  valid_from: string
  valid_until: string
  useSchedule: boolean
  schedule_start: string
  schedule_end: string
  useMaxUses: boolean
  max_uses: string
  hasVehicle: boolean
  v_brand: string
  v_model: string
  v_color: string
  v_plate: string
}

function emptyForm(): Form {
  const { valid_from, valid_until } = makeDefaults()
  return {
    invitation_type: '', visitorMode: 'free',
    visitor_id: '', visitor_name: '', reason: '',
    valid_from, valid_until,
    useSchedule: false, schedule_start: '08:00', schedule_end: '20:00',
    useMaxUses: false, max_uses: '1',
    hasVehicle: false, v_brand: '', v_model: '', v_color: '', v_plate: '',
  }
}

interface Props {
  open: boolean
  onClose: () => void
  onCreated: (inv: InvitationResponse) => void
}

export function InvitationWizard({ open, onClose, onCreated }: Props) {
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<Form>(emptyForm)
  const [visitors, setVisitors] = useState<VisitorResponse[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setStep(1)
    setForm(emptyForm())
    setError(null)
    visitorsApi.list().then(setVisitors).catch(() => {})
  }, [open])

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function canNext(): boolean {
    if (step === 1) return !!form.invitation_type
    if (step === 2) {
      const hasVisitor = form.visitorMode === 'catalog' ? !!form.visitor_id : !!form.visitor_name.trim()
      return hasVisitor && !!form.reason.trim() && !!form.valid_from && !!form.valid_until
    }
    return true
  }

  async function submit() {
    setSubmitting(true)
    setError(null)
    try {
      const payload: InvitationCreate = {
        invitation_type: form.invitation_type as InvitationType,
        reason: form.reason.trim(),
        valid_from: form.valid_from + ':00',
        valid_until: form.valid_until + ':00',
      }
      if (form.visitorMode === 'catalog') payload.visitor_id = Number(form.visitor_id)
      else payload.visitor_name = form.visitor_name.trim()
      if (form.useSchedule) {
        payload.schedule_start = form.schedule_start
        payload.schedule_end = form.schedule_end
      }
      if (form.useMaxUses && form.max_uses) payload.max_uses = Number(form.max_uses)
      if (form.hasVehicle && form.v_plate.trim()) {
        payload.vehicle = {
          brand: form.v_brand.trim(),
          model: form.v_model.trim(),
          color: form.v_color.trim(),
          license_plate: form.v_plate.trim(),
        }
      }
      const inv = await invitationsApi.create(payload)
      onCreated(inv)
      onClose()
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Error al crear la invitación'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" />
        <Dialog.Content
          className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:top-1/2 sm:-translate-y-1/2 sm:max-w-lg sm:w-full z-50 outline-none"
          aria-describedby={undefined}
        >
          <div className="bg-[#131929] border border-white/[0.08] rounded-t-2xl sm:rounded-2xl flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-white/[0.06] shrink-0">
              <div>
                <Dialog.Title className="text-sm font-semibold text-white">
                  {STEP_LABELS[step - 1]}
                </Dialog.Title>
                <p className="text-xs text-slate-500 mt-0.5">Paso {step} de 4</p>
              </div>
              <button
                onClick={onClose}
                className="text-slate-500 hover:text-slate-300 transition-colors p-1.5 rounded-lg hover:bg-white/[0.05]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="flex gap-1 px-5 pt-3 shrink-0">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className={cn(
                    'h-0.5 flex-1 rounded-full transition-colors duration-300',
                    s <= step ? 'bg-blue-500' : 'bg-white/[0.08]',
                  )}
                />
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {step === 1 && <Step1 form={form} set={set} />}
              {step === 2 && <Step2 form={form} set={set} visitors={visitors} />}
              {step === 3 && <Step3 form={form} set={set} />}
              {step === 4 && <Step4 form={form} visitors={visitors} />}
            </div>

            {/* Error */}
            {error && (
              <p className="px-5 py-2 text-xs text-red-400 bg-red-500/10 shrink-0">{error}</p>
            )}

            {/* Footer */}
            <div className="px-5 py-4 border-t border-white/[0.06] flex items-center gap-2 shrink-0">
              {step > 1 && (
                <button
                  onClick={() => setStep(s => (s - 1) as Step)}
                  className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-200 transition-colors px-2 py-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Atrás
                </button>
              )}
              <div className="flex-1" />
              {step < 4 ? (
                <button
                  onClick={() => setStep(s => (s + 1) as Step)}
                  disabled={!canNext()}
                  className={cn(
                    'flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-medium transition-all',
                    canNext()
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-white/[0.05] text-slate-600 cursor-not-allowed',
                  )}
                >
                  Siguiente
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-all disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {submitting ? 'Creando...' : 'Crear invitación'}
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/* ───────── Step 1: tipo ───────── */
function Step1({
  form,
  set,
}: {
  form: Form
  set: <K extends keyof Form>(k: K, v: Form[K]) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TYPE_DEFS.map(({ type, icon: Icon, label, desc }) => {
        const active = form.invitation_type === type
        return (
          <button
            key={type}
            onClick={() => set('invitation_type', type)}
            className={cn(
              'text-left p-3 rounded-xl border transition-all',
              active
                ? 'bg-blue-600/20 border-blue-500/40'
                : 'bg-white/[0.03] border-white/[0.07] hover:border-white/[0.15]',
            )}
          >
            <Icon
              className={cn('w-5 h-5 mb-1.5', active ? 'text-blue-400' : 'text-slate-500')}
            />
            <p className={cn('text-xs font-medium', active ? 'text-white' : 'text-slate-300')}>
              {label}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{desc}</p>
          </button>
        )
      })}
    </div>
  )
}

/* ───────── Step 2: visitante + fechas ───────── */
function Step2({
  form,
  set,
  visitors,
}: {
  form: Form
  set: <K extends keyof Form>(k: K, v: Form[K]) => void
  visitors: VisitorResponse[]
}) {
  return (
    <div className="space-y-4">
      {/* Visitante */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Visitante</label>

        {visitors.length > 0 && (
          <div className="flex gap-1 bg-white/[0.04] border border-white/[0.06] rounded-lg p-0.5">
            {(['catalog', 'free'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => set('visitorMode', mode)}
                className={cn(
                  'flex-1 text-xs py-1.5 rounded-md transition-all',
                  form.visitorMode === mode ? 'bg-blue-600/30 text-blue-400' : 'text-slate-500',
                )}
              >
                {mode === 'catalog' ? 'Del catálogo' : 'Nombre libre'}
              </button>
            ))}
          </div>
        )}

        {form.visitorMode === 'catalog' && visitors.length > 0 ? (
          <select
            value={form.visitor_id}
            onChange={(e) => set('visitor_id', e.target.value)}
            className={cn(inputCls, 'cursor-pointer')}
          >
            <option value="">Selecciona un visitante...</option>
            {visitors.map((v) => (
              <option key={v.id} value={String(v.id)}>
                {v.full_name}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            value={form.visitor_name}
            onChange={(e) => set('visitor_name', e.target.value)}
            placeholder="Nombre completo del visitante"
            className={inputCls}
          />
        )}
      </div>

      {/* Motivo */}
      <Field label="Motivo de la visita">
        <input
          type="text"
          value={form.reason}
          onChange={(e) => set('reason', e.target.value)}
          placeholder="Ej. Revisión de plomería"
          className={inputCls}
        />
      </Field>

      {/* Fechas */}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Válido desde">
          <input
            type="datetime-local"
            value={form.valid_from}
            onChange={(e) => set('valid_from', e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Válido hasta">
          <input
            type="datetime-local"
            value={form.valid_until}
            onChange={(e) => set('valid_until', e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>

      {/* Máximo usos */}
      <ToggleSection
        label="Limitar número de usos"
        checked={form.useMaxUses}
        onChange={(v) => set('useMaxUses', v)}
      >
        <input
          type="number"
          min={1}
          value={form.max_uses}
          onChange={(e) => set('max_uses', e.target.value)}
          className={cn(inputCls, 'max-w-32')}
        />
      </ToggleSection>

      {/* Horario */}
      <ToggleSection
        label="Restricción de horario"
        checked={form.useSchedule}
        onChange={(v) => set('useSchedule', v)}
      >
        <div className="grid grid-cols-2 gap-2">
          <Field label="Desde">
            <input
              type="time"
              value={form.schedule_start}
              onChange={(e) => set('schedule_start', e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Hasta">
            <input
              type="time"
              value={form.schedule_end}
              onChange={(e) => set('schedule_end', e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
      </ToggleSection>
    </div>
  )
}

/* ───────── Step 3: vehículo ───────── */
function Step3({
  form,
  set,
}: {
  form: Form
  set: <K extends keyof Form>(k: K, v: Form[K]) => void
}) {
  return (
    <div className="space-y-4">
      <ToggleSection
        label="El visitante viene en vehículo"
        checked={form.hasVehicle}
        onChange={(v) => set('hasVehicle', v)}
      >
        <div className="grid grid-cols-2 gap-2">
          <Field label="Marca">
            <input
              type="text"
              value={form.v_brand}
              onChange={(e) => set('v_brand', e.target.value)}
              placeholder="Toyota"
              className={inputCls}
            />
          </Field>
          <Field label="Modelo">
            <input
              type="text"
              value={form.v_model}
              onChange={(e) => set('v_model', e.target.value)}
              placeholder="Corolla"
              className={inputCls}
            />
          </Field>
          <Field label="Color">
            <input
              type="text"
              value={form.v_color}
              onChange={(e) => set('v_color', e.target.value)}
              placeholder="Blanco"
              className={inputCls}
            />
          </Field>
          <Field label="Placa">
            <input
              type="text"
              value={form.v_plate}
              onChange={(e) => set('v_plate', e.target.value.toUpperCase())}
              placeholder="ABC-123"
              className={inputCls}
            />
          </Field>
        </div>
      </ToggleSection>

      {!form.hasVehicle && (
        <p className="text-sm text-slate-500 text-center py-8">
          Sin vehículo — puedes saltar este paso.
        </p>
      )}
    </div>
  )
}

/* ───────── Step 4: resumen ───────── */
function Step4({ form, visitors }: { form: Form; visitors: VisitorResponse[] }) {
  const typeDef = TYPE_DEFS.find((t) => t.type === form.invitation_type)
  const Icon = typeDef?.icon ?? UserCheck

  const visitorLabel =
    form.visitorMode === 'catalog'
      ? visitors.find((v) => String(v.id) === form.visitor_id)?.full_name ?? '—'
      : form.visitor_name

  const fmtDate = (s: string) =>
    new Date(s).toLocaleString('es-MX', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })

  return (
    <div className="space-y-3">
      <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 space-y-3">
        <SummaryRow icon={<Icon className="w-4 h-4" />} label="Tipo" value={typeDef?.label ?? ''} />
        <SummaryRow label="Visitante" value={visitorLabel} />
        <SummaryRow label="Motivo" value={form.reason} />
        <SummaryRow label="Desde" value={fmtDate(form.valid_from)} />
        <SummaryRow label="Hasta" value={fmtDate(form.valid_until)} />
        {form.useMaxUses && (
          <SummaryRow label="Usos máximos" value={form.max_uses} />
        )}
        {form.useSchedule && (
          <SummaryRow label="Horario" value={`${form.schedule_start} – ${form.schedule_end}`} />
        )}
        {form.hasVehicle && form.v_plate && (
          <SummaryRow
            label="Vehículo"
            value={`${form.v_brand} ${form.v_model} ${form.v_color} · ${form.v_plate}`}
          />
        )}
      </div>
      <p className="text-xs text-slate-500 text-center">
        Revisa los datos antes de crear la invitación.
      </p>
    </div>
  )
}

/* ───────── helpers ───────── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-slate-500">{label}</label>
      {children}
    </div>
  )
}

function ToggleSection({
  label,
  checked,
  onChange,
  children,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors"
      >
        <div
          className={cn(
            'w-9 h-5 rounded-full border transition-colors relative flex items-center',
            checked
              ? 'bg-blue-600 border-blue-500'
              : 'bg-white/[0.06] border-white/[0.10]',
          )}
        >
          <span
            className={cn(
              'absolute w-3.5 h-3.5 rounded-full bg-white transition-all shadow',
              checked ? 'left-[18px]' : 'left-[3px]',
            )}
          />
        </div>
        {label}
      </button>
      {checked && children}
    </div>
  )
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-2">
      {icon && <span className="text-slate-500 mt-0.5 shrink-0">{icon}</span>}
      <div className="flex-1 min-w-0">
        <span className="text-xs text-slate-500">{label}: </span>
        <span className="text-xs text-slate-200">{value}</span>
      </div>
    </div>
  )
}
