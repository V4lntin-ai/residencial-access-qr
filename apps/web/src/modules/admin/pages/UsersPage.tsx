import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, X, Loader2, Check, Users, Mail, Lock, Phone, User } from 'lucide-react'
import { usersApi } from '@/shared/api/users'
import { residencesApi } from '@/shared/api/residences'
import type { UserResponse, UserCreate, UserStatus } from '@/shared/types/user'
import type { UserRole } from '@/shared/types/auth'
import type { ResidenceResponse } from '@/shared/types/residence'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

const inputCls =
  'w-full h-12 bg-[#f2f4f6] border border-[#c7c5cd]/60 rounded-2xl px-4 text-[14px] text-[#191c1e] ' +
  'placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/15 transition-all'

const inputWithIconCls = inputCls + ' pl-10'

const ROLE_CONFIG: Record<UserRole, { label: string; bg: string; text: string }> = {
  ADMIN:    { label: 'Admin',     bg: 'rgba(124,58,237,0.10)', text: '#7c3aed' },
  GUARD:    { label: 'Guardia',   bg: 'rgba(46,91,255,0.10)',  text: '#2e5bff' },
  RESIDENT: { label: 'Residente', bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
}

const STATUS_CONFIG: Record<UserStatus, { label: string; nextStatus: UserStatus; bg: string; text: string }> = {
  active:    { label: 'Activo',     nextStatus: 'inactive', bg: 'rgba(0,152,105,0.10)',  text: '#009869' },
  inactive:  { label: 'Inactivo',   nextStatus: 'active',   bg: '#eceef0',               text: '#46464c' },
  suspended: { label: 'Suspendido', nextStatus: 'active',   bg: 'rgba(186,26,26,0.10)',  text: '#ba1a1a' },
}

const ROLE_FILTER_OPTIONS: { value: UserRole | ''; label: string }[] = [
  { value: '',          label: 'Todos' },
  { value: 'ADMIN',    label: 'Admins' },
  { value: 'GUARD',    label: 'Guardias' },
  { value: 'RESIDENT', label: 'Residentes' },
]

const AVATAR_COLORS = ['#2e5bff', '#009869', '#d97706', '#7c3aed', '#0891b2', '#ba1a1a']
function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % AVATAR_COLORS.length
  return AVATAR_COLORS[h]
}

interface UserForm {
  email: string; password: string; full_name: string; phone: string
  role: UserRole; residence_id: string; shift: string; booth: string
}

function emptyForm(): UserForm {
  return { email: '', password: '', full_name: '', phone: '', role: 'RESIDENT', residence_id: '', shift: '', booth: '' }
}

export function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<UserForm>(emptyForm())
  const [residences, setResidences] = useState<ResidenceResponse[]>([])
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    usersApi.list().then(setUsers).finally(() => setLoading(false))
  }, [])

  function openCreate() {
    setForm(emptyForm())
    setFormError(null)
    setModalOpen(true)
    residencesApi.list().then(setResidences).catch(() => {})
  }

  function setF<K extends keyof UserForm>(key: K, value: UserForm[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function save() {
    if (!form.email.trim() || !form.password || !form.full_name.trim()) return
    setSaving(true)
    setFormError(null)
    try {
      const body: UserCreate = {
        email: form.email.trim(),
        password: form.password,
        full_name: form.full_name.trim(),
        role: form.role,
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        ...(form.role === 'RESIDENT' && form.residence_id ? { residence_id: Number(form.residence_id) } : {}),
        ...(form.role === 'GUARD' && form.shift.trim() ? { shift: form.shift.trim() } : {}),
        ...(form.role === 'GUARD' && form.booth.trim() ? { booth: form.booth.trim() } : {}),
      }
      const created = await usersApi.create(body)
      setUsers((prev) => [created, ...prev])
      setModalOpen(false)
    } catch (err: unknown) {
      setFormError(
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Error al crear el usuario',
      )
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus(user: UserResponse) {
    setTogglingId(user.id)
    try {
      const next = STATUS_CONFIG[user.status].nextStatus
      const updated = await usersApi.updateStatus(user.id, next)
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)))
    } finally {
      setTogglingId(null)
    }
  }

  const filtered = roleFilter ? users.filter((u) => u.role === roleFilter) : users
  const canSave = form.email.trim() && form.password && form.full_name.trim()

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-2xl">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Gestión</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Usuarios</h1>
          <p className="text-[14px] text-[#77767d] mt-0.5">
            {users.length} usuario{users.length !== 1 ? 's' : ''} en el fraccionamiento
          </p>
        </div>
        <button
          onClick={openCreate}
          className="btn-primary-glow text-white font-semibold text-[13px] h-11 px-5 rounded-2xl flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Nuevo usuario
        </button>
      </div>

      {/* Role filter pills */}
      <div className="flex gap-2 flex-wrap">
        {ROLE_FILTER_OPTIONS.map((o) => (
          <button
            key={o.value}
            onClick={() => setRoleFilter(o.value as UserRole | '')}
            className={cn(
              'px-4 py-2 rounded-2xl text-[13px] font-semibold transition-all',
              roleFilter === o.value
                ? 'bg-[#1a1c2e] text-white shadow-[0_3px_10px_rgba(1,2,17,0.20)]'
                : 'bg-[#eceef0] text-[#46464c] hover:bg-[#e0e3e5]',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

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
          <p className="font-semibold text-[15px] text-[#010211] mb-1">Sin usuarios</p>
          <p className="text-[13px] text-[#77767d]">
            {roleFilter ? 'Sin usuarios con este rol' : 'Sin usuarios registrados'}
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((user, i) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <UserCard user={user} toggling={togglingId === user.id} onToggleStatus={() => toggleStatus(user)} />
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Dialog.Root open={modalOpen} onOpenChange={(open) => !open && setModalOpen(false)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50" />
          <Dialog.Content
            className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:top-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-md z-50 outline-none px-4 sm:px-0"
            aria-describedby={undefined}
          >
            <div className="glass-high rounded-t-[1.75rem] sm:rounded-[1.75rem] flex flex-col max-h-[90vh] shadow-2xl">
              {/* Modal header */}
              <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-[#c7c5cd]/40 shrink-0">
                <Dialog.Title className="text-[16px] font-semibold text-[#010211]">Nuevo usuario</Dialog.Title>
                <button
                  onClick={() => setModalOpen(false)}
                  className="text-[#77767d] hover:text-[#010211] transition-colors p-1.5 rounded-xl hover:bg-[#eceef0]"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              {/* Modal body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {/* Rol */}
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Rol *</label>
                  <div className="flex gap-2">
                    {(['RESIDENT', 'GUARD', 'ADMIN'] as UserRole[]).map((r) => {
                      const cfg = ROLE_CONFIG[r]
                      return (
                        <button
                          key={r}
                          onClick={() => setF('role', r)}
                          className="flex-1 py-2.5 rounded-2xl text-[13px] font-semibold border transition-all"
                          style={
                            form.role === r
                              ? { backgroundColor: cfg.bg, color: cfg.text, borderColor: 'transparent' }
                              : { backgroundColor: '#eceef0', color: '#46464c', borderColor: 'transparent' }
                          }
                        >
                          {cfg.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Nombre */}
                <FormField label="Nombre completo *">
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                    <input type="text" value={form.full_name} onChange={(e) => setF('full_name', e.target.value)} placeholder="Juan Pérez" className={inputWithIconCls} autoFocus />
                  </div>
                </FormField>

                {/* Email */}
                <FormField label="Correo electrónico *">
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                    <input type="email" value={form.email} onChange={(e) => setF('email', e.target.value)} placeholder="correo@ejemplo.com" className={inputWithIconCls} />
                  </div>
                </FormField>

                {/* Contraseña */}
                <FormField label="Contraseña *">
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                    <input type="password" value={form.password} onChange={(e) => setF('password', e.target.value)} placeholder="Mínimo 8 caracteres" className={inputWithIconCls} />
                  </div>
                </FormField>

                {/* Teléfono */}
                <FormField label="Teléfono (opcional)">
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                    <input type="tel" value={form.phone} onChange={(e) => setF('phone', e.target.value)} placeholder="+52 55 1234 5678" className={inputWithIconCls} />
                  </div>
                </FormField>

                {/* Domicilio — solo RESIDENT */}
                {form.role === 'RESIDENT' && (
                  <FormField label="Domicilio">
                    <select
                      value={form.residence_id}
                      onChange={(e) => setF('residence_id', e.target.value)}
                      className={inputCls + ' cursor-pointer'}
                    >
                      <option value="">Selecciona un domicilio…</option>
                      {residences.map((r) => (
                        <option key={r.id} value={String(r.id)}>
                          {r.street} #{r.number}{r.additional_info ? ` (${r.additional_info})` : ''}
                        </option>
                      ))}
                    </select>
                  </FormField>
                )}

                {/* Turno/Garita — solo GUARD */}
                {form.role === 'GUARD' && (
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="Turno">
                      <input type="text" value={form.shift} onChange={(e) => setF('shift', e.target.value)} placeholder="Mañana" className={inputCls} />
                    </FormField>
                    <FormField label="Garita">
                      <input type="text" value={form.booth} onChange={(e) => setF('booth', e.target.value)} placeholder="Norte" className={inputCls} />
                    </FormField>
                  </div>
                )}
              </div>

              {formError && (
                <p className="px-6 py-3 text-[12px] chip-error border-t border-[#c7c5cd]/40 shrink-0">{formError}</p>
              )}

              {/* Modal footer */}
              <div className="px-6 py-4 border-t border-[#c7c5cd]/40 flex gap-3 shrink-0">
                <button
                  onClick={() => setModalOpen(false)}
                  className="flex-1 h-12 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[13px] hover:bg-[#eceef0] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={save}
                  disabled={saving || !canSave}
                  className={cn(
                    'flex-1 h-12 rounded-2xl font-semibold text-[13px] flex items-center justify-center gap-2 transition-all',
                    canSave ? 'btn-primary-glow text-white' : 'bg-[#eceef0] text-[#c7c5cd] cursor-not-allowed',
                  )}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" strokeWidth={2} />}
                  {saving ? 'Creando…' : 'Crear usuario'}
                </button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </motion.div>
  )
}

function UserCard({
  user, toggling, onToggleStatus,
}: {
  user: UserResponse
  toggling: boolean
  onToggleStatus: () => void
}) {
  const role = ROLE_CONFIG[user.role]
  const status = STATUS_CONFIG[user.status]
  const initials = user.full_name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const color = avatarColor(user.full_name)

  return (
    <GlassCard className="px-4 py-3.5">
      <div className="flex items-center gap-3.5">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}18` }}
        >
          <span className="text-[12px] font-semibold" style={{ color }}>{initials}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-[13px] font-semibold text-[#010211] truncate">{user.full_name}</p>
            <span
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
              style={{ backgroundColor: role.bg, color: role.text }}
            >
              {role.label}
            </span>
          </div>
          <p className="text-[12px] text-[#77767d] mt-0.5 truncate">{user.email}</p>
        </div>

        <button
          onClick={onToggleStatus}
          disabled={toggling}
          title={`Estado: ${status.label} — clic para cambiar`}
          className="shrink-0 flex items-center px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all disabled:opacity-50 hover:opacity-80"
          style={{ backgroundColor: status.bg, color: status.text }}
        >
          {toggling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : status.label}
        </button>
      </div>
    </GlassCard>
  )
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">{label}</label>
      {children}
    </div>
  )
}
