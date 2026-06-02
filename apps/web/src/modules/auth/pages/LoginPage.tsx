"use client"

import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Eye, EyeOff, Lock, Mail, ShieldCheck,
  QrCode, Users, Bell, ArrowRight,
} from 'lucide-react'
import { useAuthContext } from '../hooks/useAuthContext'
import { cn } from '@/shared/lib/utils'
import type { UserRole } from '@/shared/types/auth'

function getRoleHome(role: UserRole): string {
  const map: Record<UserRole, string> = {
    ADMIN: '/admin',
    GUARD: '/guardia',
    RESIDENT: '/residente',
  }
  return map[role]
}

const features = [
  {
    icon: QrCode,
    title: 'Accesos con QR',
    desc: 'Genera códigos únicos e intransferibles para cada visita.',
  },
  {
    icon: Users,
    title: 'Gestión de visitantes',
    desc: 'Crea y administra tu catálogo de visitantes frecuentes.',
  },
  {
    icon: Bell,
    title: 'Alertas en tiempo real',
    desc: 'Recibe notificaciones de cada entrada y salida.',
  },
]

const inputCls =
  'w-full bg-[#f2f4f6] border border-[#c7c5cd]/60 rounded-2xl pl-10 pr-4 py-3.5 text-[14px] text-[#191c1e] ' +
  'placeholder:text-[#77767d] outline-none transition-all duration-200 ' +
  'focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/15'

export function LoginPage() {
  const { login, isAuthenticated, user } = useAuthContext()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isAuthenticated && user) {
    const from = (location.state as { from?: Location })?.from?.pathname
    navigate(from ?? getRoleHome(user.role), { replace: true })
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    try {
      await login({ email, password })
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Correo o contraseña incorrectos.'
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="light-root min-h-screen flex bg-[#f7f9fb] relative overflow-hidden">
      {/* ── Left brand panel (desktop) ─────────────────────────────────── */}
      <div className="hidden lg:flex flex-col justify-between w-[46%] bg-[#1a1c2e] p-12 relative overflow-hidden shrink-0">
        {/* Dot grid */}
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        {/* Ambient orbs */}
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-[#2e5bff]/15 blur-[80px] pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-[#009869]/10 blur-[80px] pointer-events-none" />

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3 relative z-10"
        >
          <div className="w-11 h-11 rounded-[0.875rem] bg-[#2e5bff]/20 border border-[#2e5bff]/30 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#b8c3ff]" strokeWidth={1.5} />
          </div>
          <div>
            <p className="font-semibold text-[16px] text-white tracking-tight leading-none">AccessQR</p>
            <p className="text-[11px] tracking-[0.07em] font-semibold uppercase text-[#82849a] mt-0.5">
              Control de Accesos
            </p>
          </div>
        </motion.div>

        {/* Main copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative z-10"
        >
          <h1 className="text-[36px] font-semibold text-white leading-[1.15] tracking-[-0.02em]">
            Acceso seguro<br />
            <span className="text-[#b8c3ff]">a tu fraccionamiento</span>
          </h1>
          <p className="text-[15px] text-[#82849a] mt-4 leading-relaxed max-w-xs">
            Gestiona visitantes, genera códigos QR y monitorea accesos en tiempo real.
          </p>

          <div className="mt-10 space-y-5">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-[0.75rem] bg-[#2e5bff]/15 border border-[#2e5bff]/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-[#b8c3ff]" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-white leading-tight">{title}</p>
                  <p className="text-[12px] text-[#82849a] mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-[11px] text-[#82849a]/60 relative z-10"
        >
          © 2025 AccessQR · Acceso restringido a personal autorizado
        </motion.p>
      </div>

      {/* ── Right form panel ────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 relative">
        {/* Mobile ambient */}
        <div className="lg:hidden absolute -top-40 -right-40 w-80 h-80 rounded-full bg-[#2e5bff]/6 blur-[100px] pointer-events-none" />
        <div className="lg:hidden absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-[#009869]/5 blur-[80px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full max-w-[420px] relative z-10"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-[0.875rem] bg-[#1a1c2e] flex items-center justify-center shadow-[0_4px_14px_rgba(1,2,17,0.25)]">
              <ShieldCheck className="w-5 h-5 text-white" strokeWidth={1.5} />
            </div>
            <div>
              <p className="font-semibold text-[15px] text-[#010211] tracking-tight leading-none">AccessQR</p>
              <p className="text-[11px] tracking-[0.06em] font-semibold uppercase text-[#77767d] mt-0.5">
                Control de Accesos
              </p>
            </div>
          </div>

          {/* Card */}
          <div className="glass-card rounded-[1.75rem] p-8">
            <div className="mb-7">
              <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#2e5bff] mb-1.5">
                Bienvenido de vuelta
              </p>
              <h2 className="text-[24px] font-semibold tracking-[-0.01em] text-[#010211] leading-snug">
                Inicia sesión
              </h2>
              <p className="text-[13px] text-[#77767d] mt-1">
                Accede a tu panel de control
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    required
                    autoComplete="email"
                    className={cn(inputCls, error && 'border-[#ba1a1a]/60 focus:border-[#ba1a1a] focus:ring-[#ba1a1a]/15')}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className={cn(inputCls, 'pr-11', error && 'border-[#ba1a1a]/60 focus:border-[#ba1a1a] focus:ring-[#ba1a1a]/15')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#77767d] hover:text-[#191c1e] transition-colors"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword
                      ? <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="chip-error rounded-2xl px-4 py-3 text-[13px]"
                >
                  {error}
                </motion.div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary-glow text-white font-semibold text-[14px] py-3.5 px-4 rounded-2xl mt-2 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                    className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white"
                  />
                ) : (
                  <>
                    Iniciar sesión
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#77767d]">
              ¿Primera vez?{' '}
              <Link
                to="/registro"
                className="font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors"
              >
                Activa tu cuenta
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
