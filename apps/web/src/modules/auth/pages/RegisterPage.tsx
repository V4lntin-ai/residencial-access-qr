import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheck, Eye, EyeOff, ArrowRight, ArrowLeft,
  Mail, Lock, User, Home as HomeIcon, MapPin, Phone, Check,
} from 'lucide-react'

const steps = [
  { id: 1, label: 'Datos personales' },
  { id: 2, label: 'Verificar acceso' },
  { id: 3, label: 'Crear contraseña' },
]

const inputCls =
  'w-full h-12 bg-[#f2f4f6] border border-[#c7c5cd]/60 rounded-2xl px-4 text-[14px] text-[#191c1e] ' +
  'placeholder:text-[#77767d] outline-none transition-all duration-200 ' +
  'focus:border-[#2e5bff] focus:ring-2 focus:ring-[#2e5bff]/15'

const inputWithIconCls = inputCls + ' pl-10'

interface Form {
  nombre: string
  apellido: string
  email: string
  telefono: string
  fraccionamiento: string
  calle: string
  numero: string
  codigoActivacion: string
  password: string
  confirmPassword: string
}

const emptyForm = (): Form => ({
  nombre: '', apellido: '', email: '', telefono: '',
  fraccionamiento: '', calle: '', numero: '', codigoActivacion: '',
  password: '', confirmPassword: '',
})

export function RegisterPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [form, setForm] = useState<Form>(emptyForm())

  function set<K extends keyof Form>(key: K) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))
  }

  const next = () => setStep((s) => Math.min(s + 1, 3))
  const back = () => setStep((s) => Math.max(s - 1, 1))

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (step < 3) { next(); return }
    setIsLoading(true)
    setTimeout(() => navigate('/login'), 1400)
  }

  return (
    <div className="light-root min-h-screen flex items-center justify-center p-5 sm:p-8 bg-[#f7f9fb] relative overflow-hidden">
      {/* Dot grid */}
      <div className="absolute inset-0 bg-dot-pattern opacity-60 pointer-events-none" aria-hidden />
      {/* Ambient orbs */}
      <div className="absolute -top-48 -right-48 w-[500px] h-[500px] rounded-full bg-[#2e5bff]/6 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -left-48 w-[420px] h-[420px] rounded-full bg-[#009869]/5 blur-[100px] pointer-events-none" />

      <div className="w-full max-w-[480px] relative z-10">

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-8"
        >
          <div className="w-10 h-10 rounded-[0.875rem] bg-[#1a1c2e] flex items-center justify-center shadow-[0_4px_14px_rgba(1,2,17,0.25)]">
            <ShieldCheck className="w-5 h-5 text-white" strokeWidth={1.5} />
          </div>
          <div>
            <p className="font-semibold text-[15px] text-[#010211] tracking-tight leading-none">AccessQR</p>
            <p className="text-[11px] tracking-[0.06em] font-semibold uppercase text-[#77767d] mt-0.5">
              Control de Accesos
            </p>
          </div>
        </motion.div>

        {/* Step progress */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="flex items-center w-full mb-8"
        >
          {Array.from({ length: steps.length * 2 - 1 }).map((_, i) => {
            if (i % 2 === 0) {
              const s = steps[i / 2]
              return (
                <div
                  key={`c-${s.id}`}
                  className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all duration-300 ${
                    step > s.id
                      ? 'bg-[#009869] text-white shadow-[0_3px_12px_rgba(0,152,105,0.30)]'
                      : step === s.id
                        ? 'bg-[#1a1c2e] text-white shadow-[0_4px_14px_rgba(1,2,17,0.25)]'
                        : 'bg-[#eceef0] text-[#77767d]'
                  }`}
                >
                  {step > s.id ? <Check className="w-4 h-4" strokeWidth={2.5} /> : s.id}
                </div>
              )
            }
            const s = steps[(i - 1) / 2]
            return (
              <div
                key={`l-${s.id}`}
                className={`flex-1 h-[2px] mx-2 rounded-full transition-colors duration-500 ${
                  step > s.id ? 'bg-[#009869]' : 'bg-[#e0e3e5]'
                }`}
              />
            )
          })}
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
        >
          <div className="glass-card rounded-[1.75rem] p-7">

            {/* Step header */}
            <div className="mb-7">
              <p className="text-[12px] font-semibold tracking-[0.07em] uppercase text-[#2e5bff] mb-1.5">
                Paso {step} de {steps.length}
              </p>
              <h2 className="text-[22px] font-semibold tracking-[-0.01em] text-[#010211] leading-snug">
                {steps[step - 1].label}
              </h2>
            </div>

            <form onSubmit={handleSubmit}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                >
                  {/* ── Step 1: Datos personales ─────────────────────────── */}
                  {step === 1 && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                            Nombre
                          </label>
                          <div className="relative">
                            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                            <input
                              placeholder="Juan"
                              value={form.nombre}
                              onChange={set('nombre')}
                              required
                              className={inputWithIconCls}
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                            Apellido
                          </label>
                          <input
                            placeholder="García"
                            value={form.apellido}
                            onChange={set('apellido')}
                            required
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Correo electrónico
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            type="email"
                            placeholder="tu@correo.com"
                            value={form.email}
                            onChange={set('email')}
                            required
                            className={inputWithIconCls}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Teléfono
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            type="tel"
                            placeholder="+52 55 1234 5678"
                            value={form.telefono}
                            onChange={set('telefono')}
                            className={inputWithIconCls}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* ── Step 2: Verificar acceso ─────────────────────────── */}
                  {step === 2 && (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Fraccionamiento
                        </label>
                        <div className="relative">
                          <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            placeholder="Residencial Las Palmas"
                            value={form.fraccionamiento}
                            onChange={set('fraccionamiento')}
                            required
                            className={inputWithIconCls}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                            Calle
                          </label>
                          <input
                            placeholder="Av. Principal"
                            value={form.calle}
                            onChange={set('calle')}
                            required
                            className={inputCls}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                            Número
                          </label>
                          <div className="relative">
                            <HomeIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                            <input
                              placeholder="#42"
                              value={form.numero}
                              onChange={set('numero')}
                              required
                              className={inputWithIconCls}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Código de activación
                        </label>
                        <input
                          placeholder="AQR-2025-XXXX"
                          value={form.codigoActivacion}
                          onChange={set('codigoActivacion')}
                          required
                          className={inputCls + ' font-mono tracking-widest'}
                        />
                        <p className="text-[11px] text-[#77767d] mt-1">
                          Código proporcionado por tu administrador
                        </p>
                      </div>
                    </>
                  )}

                  {/* ── Step 3: Contraseña ───────────────────────────────── */}
                  {step === 3 && (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Contraseña
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Mínimo 8 caracteres"
                            value={form.password}
                            onChange={set('password')}
                            required
                            className={inputWithIconCls + ' pr-11'}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#77767d] hover:text-[#191c1e] transition-colors"
                            aria-label={showPassword ? 'Ocultar' : 'Mostrar'}
                          >
                            {showPassword
                              ? <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                              : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[13px] font-semibold tracking-[0.04em] text-[#191c1e]">
                          Confirmar contraseña
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77767d]" strokeWidth={1.5} />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Repite tu contraseña"
                            value={form.confirmPassword}
                            onChange={set('confirmPassword')}
                            required
                            className={inputWithIconCls}
                          />
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#eceef0]/80 border border-[#c7c5cd]/50">
                        <p className="text-[12px] font-semibold tracking-[0.04em] text-[#46464c] mb-3">
                          Tu contraseña debe incluir:
                        </p>
                        <ul className="space-y-2">
                          {[
                            'Al menos 8 caracteres',
                            'Una letra mayúscula',
                            'Un número',
                            'Un carácter especial (!@#$…)',
                          ].map((req) => (
                            <li key={req} className="flex items-center gap-2.5 text-[12px] text-[#77767d]">
                              <div className="w-4 h-4 rounded-full border border-[#c7c5cd] flex items-center justify-center shrink-0">
                                <div className="w-1.5 h-1.5 rounded-full bg-[#c7c5cd]" />
                              </div>
                              {req}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Navigation */}
              <div className="flex gap-3 mt-7">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={back}
                    className="flex-1 h-12 rounded-2xl border border-[#c7c5cd]/70 text-[#46464c] font-semibold text-[14px] flex items-center justify-center gap-2 hover:bg-[#eceef0] transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                    Anterior
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`h-12 rounded-2xl btn-primary-glow text-white font-semibold text-[14px] border-0 flex items-center justify-center gap-2 disabled:opacity-60 ${step === 1 ? 'w-full' : 'flex-1'}`}
                >
                  {isLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                      className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white"
                    />
                  ) : step === 3 ? (
                    <>Activar cuenta <ArrowRight className="w-4 h-4" strokeWidth={2} /></>
                  ) : (
                    <>Siguiente <ArrowRight className="w-4 h-4" strokeWidth={2} /></>
                  )}
                </button>
              </div>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#77767d]">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="font-semibold text-[#2e5bff] hover:text-[#0040e0] transition-colors">
                Inicia sesión
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
