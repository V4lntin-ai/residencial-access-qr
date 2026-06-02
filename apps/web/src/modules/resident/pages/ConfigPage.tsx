import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, Bell, Shield, Moon, ChevronRight, Eye, EyeOff,
  Loader2, Check, Trash2, Sun, Smartphone, Mail, Phone, Home,
  MapPin, Lock, LogOut,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import { residentsApi, type ResidentProfile } from '@/shared/api/residents'
import { GlassCard } from '@/shared/components/GlassCard'
import { cn } from '@/shared/lib/utils'

type Tab = 'profile' | 'notifications' | 'security' | 'appearance'

const TABS: { id: Tab; icon: React.ElementType; label: string }[] = [
  { id: 'profile',       icon: User,   label: 'Perfil'         },
  { id: 'notifications', icon: Bell,   label: 'Notificaciones' },
  { id: 'security',      icon: Shield, label: 'Seguridad'      },
  { id: 'appearance',    icon: Moon,   label: 'Apariencia'     },
]

const inputCls =
  'w-full h-11 bg-[#f2f4f6] border border-[#c7c5cd]/60 rounded-2xl px-4 text-[13px] text-[#191c1e] ' +
  'placeholder:text-[#77767d] outline-none focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/10 transition-all'

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn('w-12 h-[26px] rounded-full transition-colors duration-200 relative shrink-0', checked ? 'bg-[#2e5bff]' : 'bg-[#c7c5cd]')}
    >
      <div className={cn('absolute top-[3px] w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200', checked ? 'translate-x-[26px]' : 'translate-x-[3px]')} />
    </button>
  )
}

function SettingRow({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <div>
        <p className="font-semibold text-[13px] text-[#010211]">{label}</p>
        {description && <p className="text-[12px] text-[#77767d] mt-0.5">{description}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  )
}

export function ConfigPage() {
  const { user, logout } = useAuthContext()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('profile')
  const [profile, setProfile] = useState<ResidentProfile | null>(null)

  useEffect(() => {
    residentsApi.getMe().then(setProfile).catch(() => {})
  }, [])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

      {/* Header */}
      <div>
        <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-1">Cuenta</p>
        <h1 className="text-[26px] font-semibold tracking-[-0.01em] text-[#010211]">Configuración</h1>
        <p className="text-[14px] text-[#77767d] mt-0.5">Administra tu cuenta y preferencias</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-5">

        {/* Left nav */}
        <GlassCard className="p-3 lg:col-span-1 h-fit">
          <nav className="space-y-0.5">
            {TABS.map((sec) => (
              <button
                key={sec.id}
                onClick={() => setTab(sec.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-all duration-200',
                  tab === sec.id
                    ? 'bg-[#1a1c2e] text-white shadow-[0_4px_14px_rgba(1,2,17,0.22)]'
                    : 'text-[#46464c] hover:text-[#010211] hover:bg-[#eceef0]',
                )}
              >
                <div className={cn('w-7 h-7 rounded-[0.5rem] flex items-center justify-center', tab === sec.id ? 'bg-white/10' : 'bg-[#eceef0]')}>
                  <sec.icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                </div>
                {sec.label}
                <ChevronRight className={cn('w-3.5 h-3.5 ml-auto transition-transform', tab === sec.id && 'rotate-90')} />
              </button>
            ))}
          </nav>
          <div className="mt-3 pt-3 border-t border-[#c7c5cd]/40">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/50 transition-all duration-200"
            >
              <div className="w-7 h-7 rounded-[0.5rem] bg-[#ffdad6]/60 flex items-center justify-center">
                <LogOut className="w-3.5 h-3.5 text-[#ba1a1a]" strokeWidth={1.5} />
              </div>
              Cerrar sesión
            </button>
          </div>
        </GlassCard>

        {/* Right panel */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">

            {/* ── Profile ─────────────────────────────────────────────────── */}
            {tab === 'profile' && (
              <motion.div key="profile" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
                <ProfileTab profile={profile} user={user} onSave={setProfile} />
              </motion.div>
            )}

            {/* ── Notifications ─────────────────────────────────────────── */}
            {tab === 'notifications' && (
              <motion.div key="notif" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
                <NotificationsTab />
              </motion.div>
            )}

            {/* ── Security ──────────────────────────────────────────────── */}
            {tab === 'security' && (
              <motion.div key="security" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
                <SecurityTab />
              </motion.div>
            )}

            {/* ── Appearance ────────────────────────────────────────────── */}
            {tab === 'appearance' && (
              <motion.div key="appearance" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
                <AppearanceTab />
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

/* ── Profile tab ─────────────────────────────────────────────────────────── */
function ProfileTab({ profile, user, onSave }: { profile: ResidentProfile | null; user: { full_name: string; email: string } | null; onSave: (p: ResidentProfile) => void }) {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const nameParts = (user?.full_name ?? '').split(' ')
  const [firstName, setFirstName] = useState(nameParts[0] ?? '')
  const [lastName, setLastName]   = useState(nameParts.slice(1).join(' '))
  const [phone, setPhone]         = useState(profile?.phone ?? '')

  const initials = [firstName[0], lastName[0]].filter(Boolean).join('').toUpperCase() || '?'

  async function save() {
    setSaving(true)
    try {
      const updated = await residentsApi.updateMe({ full_name: `${firstName} ${lastName}`.trim(), phone: phone || undefined })
      onSave(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } finally { setSaving(false) }
  }

  return (
    <GlassCard className="p-6">
      <p className="font-semibold text-[16px] text-[#010211] mb-5">Información personal</p>

      {/* Avatar row */}
      <div className="flex items-center gap-4 mb-7 p-4 rounded-2xl bg-[#eceef0]/70">
        <div className="w-14 h-14 rounded-full bg-[#1a1c2e] flex items-center justify-center text-[18px] font-semibold text-white shrink-0">
          {initials}
        </div>
        <div>
          <p className="font-semibold text-[14px] text-[#010211]">{firstName} {lastName}</p>
          <p className="text-[12px] text-[#77767d] mt-0.5">
            Residente{profile?.residence ? ` · Casa #${profile.residence.number}` : ''}
          </p>
        </div>
        <button className="ml-auto h-9 px-4 rounded-xl border border-[#c7c5cd]/70 text-[12px] font-semibold text-[#46464c] hover:bg-white transition-colors">
          Cambiar foto
        </button>
      </div>

      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          {[
            { id: 'nombre',   label: 'Nombre',   value: firstName, onChange: setFirstName  },
            { id: 'apellido', label: 'Apellido',  value: lastName,  onChange: setLastName   },
          ].map((f) => (
            <div key={f.id} className="space-y-1.5">
              <label htmlFor={f.id} className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">{f.label}</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                <input id={f.id} value={f.value} onChange={(e) => f.onChange(e.target.value)} className={cn(inputCls, 'pl-10')} />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Correo electrónico</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
            <input id="email" type="email" value={user?.email ?? ''} disabled className={cn(inputCls, 'pl-10 opacity-60 cursor-not-allowed')} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="telefono" className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Teléfono</label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
            <input id="telefono" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+52 55 1234 5678" className={cn(inputCls, 'pl-10')} />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Número de casa</label>
            <div className="relative">
              <Home className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
              <input value={profile?.residence ? `#${profile.residence.number}` : '—'} disabled className={cn(inputCls, 'pl-10 opacity-60 cursor-not-allowed')} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">Fraccionamiento</label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
              <input value={profile?.residence ? profile.residence.street : '—'} disabled className={cn(inputCls, 'pl-10 opacity-60 cursor-not-allowed')} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end mt-6">
        <button
          onClick={save}
          disabled={saving}
          className="h-11 px-6 rounded-2xl btn-primary-glow text-white font-semibold text-[13px] border-0 flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" strokeWidth={2} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
          {saved ? '¡Guardado!' : 'Guardar cambios'}
        </button>
      </div>
    </GlassCard>
  )
}

/* ── Notifications tab ───────────────────────────────────────────────────── */
function NotificationsTab() {
  const [notif, setNotif] = useState({
    pushNotif:      true,
    emailNotif:     false,
    newEntry:       true,
    newExit:        true,
    deniedAccess:   true,
    expiringCodes:  true,
  })
  function toggle(key: keyof typeof notif) { setNotif((n) => ({ ...n, [key]: !n[key] })) }

  return (
    <GlassCard className="p-6">
      <p className="font-semibold text-[16px] text-[#010211] mb-5">Preferencias de notificación</p>

      <div className="rounded-2xl bg-[#eceef0]/70 px-4 divide-y divide-[#c7c5cd]/40 mb-5">
        <SettingRow label="Notificaciones push"      description="Recibe alertas en tu dispositivo"    checked={notif.pushNotif}  onChange={() => toggle('pushNotif')}  />
        <SettingRow label="Notificaciones por email" description="Recibe un resumen diario por correo" checked={notif.emailNotif} onChange={() => toggle('emailNotif')} />
      </div>

      <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-3">Eventos</p>
      <div className="rounded-2xl bg-[#eceef0]/70 px-4 divide-y divide-[#c7c5cd]/40">
        <SettingRow label="Nueva entrada"       description="Cuando un visitante ingresa"    checked={notif.newEntry}      onChange={() => toggle('newEntry')}      />
        <SettingRow label="Nueva salida"        description="Cuando un visitante sale"       checked={notif.newExit}       onChange={() => toggle('newExit')}       />
        <SettingRow label="Acceso denegado"     description="Cuando se rechaza un intento"   checked={notif.deniedAccess}  onChange={() => toggle('deniedAccess')}  />
        <SettingRow label="Códigos por expirar" description="48 h antes de vencer"           checked={notif.expiringCodes} onChange={() => toggle('expiringCodes')} />
      </div>

      <div className="flex justify-end mt-6">
        <button className="h-11 px-6 rounded-2xl btn-primary-glow text-white font-semibold text-[13px] border-0 flex items-center gap-2">
          <Save className="w-4 h-4" strokeWidth={1.5} />
          Guardar preferencias
        </button>
      </div>
    </GlassCard>
  )
}

/* ── Security tab ────────────────────────────────────────────────────────── */
function SecurityTab() {
  const [showPass, setShowPass] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [saved, setSaved]       = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [fields, setFields]     = useState({ current: '', next: '', confirm: '' })

  function setF(k: keyof typeof fields, v: string) { setFields((f) => ({ ...f, [k]: v })) }

  async function save() {
    setError(null)
    if (fields.next !== fields.confirm) { setError('Las contraseñas no coinciden'); return }
    if (fields.next.length < 8) { setError('La contraseña debe tener al menos 8 caracteres'); return }
    setSaving(true)
    try {
      await residentsApi.changePassword({ current_password: fields.current, new_password: fields.next })
      setSaved(true)
      setFields({ current: '', next: '', confirm: '' })
      setTimeout(() => setSaved(false), 2500)
    } catch (err: unknown) {
      setError((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? 'Error al actualizar')
    } finally { setSaving(false) }
  }

  return (
    <GlassCard className="p-6">
      <p className="font-semibold text-[16px] text-[#010211] mb-5">Seguridad de la cuenta</p>

      <div className="space-y-4 mb-7">
        {[
          { key: 'current' as const, label: 'Contraseña actual',    placeholder: '••••••••',          showToggle: true },
          { key: 'next'    as const, label: 'Nueva contraseña',     placeholder: 'Mínimo 8 caracteres', showToggle: false },
          { key: 'confirm' as const, label: 'Confirmar contraseña', placeholder: 'Repite tu contraseña', showToggle: false },
        ].map((f) => (
          <div key={f.key} className="space-y-1.5">
            <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">{f.label}</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
              <input
                type={showPass && f.showToggle ? 'text' : 'password'}
                value={fields[f.key]}
                onChange={(e) => setF(f.key, e.target.value)}
                placeholder={f.placeholder}
                className={cn(inputCls, 'pl-10', f.showToggle && 'pr-11')}
              />
              {f.showToggle && (
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#77767d] hover:text-[#191c1e] transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-5 p-3 bg-[rgba(186,26,26,0.08)] rounded-2xl border border-[rgba(186,26,26,0.20)]">
          <p className="text-[12px] text-[#ba1a1a]">{error}</p>
        </div>
      )}

      {/* 2FA */}
      <div className="rounded-2xl bg-[#efefff] border border-[#2e5bff]/20 p-4 flex items-center justify-between mb-7">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[0.75rem] bg-[#2e5bff]/15 flex items-center justify-center">
            <Smartphone className="w-5 h-5 text-[#2e5bff]" strokeWidth={1.5} />
          </div>
          <div>
            <p className="font-semibold text-[13px] text-[#010211]">Verificación en dos pasos</p>
            <p className="text-[12px] text-[#77767d]">Agrega una capa extra de seguridad</p>
          </div>
        </div>
        <button className="h-9 px-4 rounded-xl border border-[#2e5bff]/40 text-[#2e5bff] text-[12px] font-semibold hover:bg-[#2e5bff]/10 transition-colors">
          Activar
        </button>
      </div>

      {/* Danger zone */}
      <div className="rounded-2xl bg-[rgba(186,26,26,0.06)] border border-[rgba(186,26,26,0.18)] p-4">
        <p className="font-semibold text-[13px] text-[#ba1a1a] mb-1">Zona peligrosa</p>
        <p className="text-[12px] text-[#77767d] mb-3">Esta acción es permanente y no se puede deshacer</p>
        <button className="h-9 px-4 rounded-xl text-[#ba1a1a] hover:bg-[#ffdad6]/60 text-[12px] font-semibold flex items-center gap-2 transition-colors">
          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
          Eliminar mi cuenta
        </button>
      </div>

      <div className="flex justify-end mt-6">
        <button
          onClick={save}
          disabled={saving}
          className="h-11 px-6 rounded-2xl btn-primary-glow text-white font-semibold text-[13px] border-0 flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" strokeWidth={2} /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
          {saved ? '¡Actualizado!' : 'Actualizar contraseña'}
        </button>
      </div>
    </GlassCard>
  )
}

/* ── Appearance tab ──────────────────────────────────────────────────────── */
function AppearanceTab() {
  const [isDark, setIsDark] = useState(false)
  const [activeTheme, setActiveTheme] = useState('Elysian')

  const themes = [
    { label: 'Elysian',   colors: ['#1a1c2e', '#2e5bff', '#f7f9fb'] },
    { label: 'Obsidiana', colors: ['#0f1117', '#00d2aa', '#f5f5f7'] },
    { label: 'Ámbar',     colors: ['#1c1410', '#d97706', '#fffbf5'] },
  ]

  return (
    <GlassCard className="p-6">
      <p className="font-semibold text-[16px] text-[#010211] mb-5">Apariencia</p>

      {/* Theme toggle */}
      <div className="rounded-2xl bg-[#eceef0]/70 p-4 flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className={cn('w-10 h-10 rounded-[0.75rem] flex items-center justify-center', isDark ? 'bg-[#1a1c2e]' : 'bg-white border border-[#c7c5cd]')}>
            {isDark
              ? <Moon className="w-5 h-5 text-white" strokeWidth={1.5} />
              : <Sun className="w-5 h-5 text-[#d97706]" strokeWidth={1.5} />}
          </div>
          <div>
            <p className="font-semibold text-[13px] text-[#010211]">{isDark ? 'Modo oscuro' : 'Modo claro'}</p>
            <p className="text-[12px] text-[#77767d]">{isDark ? 'Interfaz con fondo oscuro' : 'Interfaz con fondo claro'}</p>
          </div>
        </div>
        <Toggle checked={isDark} onChange={setIsDark} />
      </div>

      <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#77767d] mb-3">Tema de color</p>
      <div className="grid grid-cols-3 gap-3">
        {themes.map((theme) => (
          <button
            key={theme.label}
            onClick={() => setActiveTheme(theme.label)}
            className={cn(
              'p-4 rounded-2xl border-2 transition-all',
              activeTheme === theme.label ? 'border-[#1a1c2e] bg-[#f2f4f6]' : 'border-[#c7c5cd]/60 hover:border-[#46464c]/40',
            )}
          >
            <div className="flex gap-1.5 mb-3">
              {theme.colors.map((c) => (
                <div key={c} className="w-6 h-6 rounded-full border border-[#c7c5cd]/30" style={{ backgroundColor: c }} />
              ))}
            </div>
            <p className="font-semibold text-[12px] text-[#010211] text-left">{theme.label}</p>
          </button>
        ))}
      </div>
    </GlassCard>
  )
}

const Save = ({ className, strokeWidth }: { className?: string; strokeWidth?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth ?? 1.5} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
  </svg>
)
