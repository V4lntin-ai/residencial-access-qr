import { useEffect, useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Home, QrCode, Users, History, Settings, LogOut, ShieldCheck, Menu, Bell } from 'lucide-react'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import { residentsApi, type ResidentProfile } from '@/shared/api/residents'
import { cn } from '@/shared/lib/utils'

const navItems = [
  { to: '/residente',               label: 'Inicio',        icon: Home,     end: true },
  { to: '/residente/nuevo-acceso',  label: 'Nuevo Acceso',  icon: QrCode           },
  { to: '/residente/visitantes',    label: 'Visitantes',    icon: Users            },
  { to: '/residente/historial',     label: 'Historial',     icon: History          },
  { to: '/residente/configuracion', label: 'Configuración', icon: Settings         },
]

const pageTitles: Record<string, string> = {
  '/residente':               'Inicio',
  '/residente/nuevo-acceso':  'Nuevo Acceso',
  '/residente/visitantes':    'Visitantes',
  '/residente/historial':     'Historial',
  '/residente/configuracion': 'Configuración',
}

function resolveTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/residente/visitantes/')) return 'Detalle de Acceso'
  return 'Panel'
}

const AVATAR_COLORS = ['#2e5bff', '#009869', '#d97706', '#7c3aed', '#0891b2', '#1a1c2e']
function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % AVATAR_COLORS.length
  return AVATAR_COLORS[h]
}

export function ResidentLayout() {
  const { user, logout } = useAuthContext()
  const navigate = useNavigate()
  const location = useLocation()
  const [profile, setProfile]   = useState<ResidentProfile | null>(null)
  const [isOpen, setIsOpen]     = useState(false)

  useEffect(() => {
    residentsApi.getMe().then(setProfile).catch(() => {})
  }, [])

  useEffect(() => { setIsOpen(false) }, [location.pathname])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const initials = (user?.full_name ?? '')
    .split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
  const color = avatarColor(user?.full_name ?? '')
  const residenceLabel = profile?.residence
    ? `Casa #${profile.residence.number} · ${profile.residence.street}`
    : 'Residente'
  const title = resolveTitle(location.pathname)

  return (
    <div className="light-root min-h-screen bg-[#f7f9fb] relative">
      {/* Dot-grid ambient texture */}
      <div className="fixed inset-0 bg-dot-pattern pointer-events-none opacity-60 z-0" aria-hidden />
      {/* Top ambient glow */}
      <div className="fixed top-0 right-0 w-[600px] h-[400px] rounded-full bg-[#2e5bff]/5 blur-[140px] pointer-events-none z-0" aria-hidden />

      {/* ── Mobile backdrop ─────────────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="lg:hidden fixed inset-0 bg-[#010211]/20 backdrop-blur-sm z-40"
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-[260px] z-40 flex flex-col',
          'bg-[rgba(255,255,255,0.94)] backdrop-blur-[40px]',
          'border-r border-white/50',
          'shadow-[4px_0_40px_rgba(26,28,46,0.06)]',
          'transition-transform duration-300 ease-out lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand */}
        <div className="px-6 py-7">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[0.875rem] bg-[#1a1c2e] flex items-center justify-center shadow-[0_4px_14px_rgba(1,2,17,0.30)] shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" strokeWidth={1.5} />
            </div>
            <p className="font-semibold text-[15px] tracking-tight text-[#010211] leading-none">
              AccessQR
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'text-[#010211]'
                    : 'text-[#46464c] hover:text-[#010211] hover:bg-[#eceef0]/70',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute inset-0 rounded-2xl bg-[#eceef0] border border-[#c7c5cd]/60"
                      transition={{ type: 'spring', bounce: 0.18, duration: 0.5 }}
                    />
                  )}
                  <div
                    className={cn(
                      'relative z-10 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200',
                      isActive ? 'bg-[#1a1c2e] shadow-[0_3px_10px_rgba(1,2,17,0.25)]' : 'bg-[#eceef0]',
                    )}
                  >
                    <item.icon
                      className={cn('w-4 h-4', isActive ? 'text-white' : 'text-[#46464c]')}
                      strokeWidth={1.5}
                    />
                  </div>
                  <span className="relative z-10">{item.label}</span>
                  {isActive && (
                    <div className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-[#2e5bff]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User profile */}
        <div className="px-3 pb-5 pt-3 border-t border-[#c7c5cd]/40 space-y-1">
          <div className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#eceef0]/70">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-semibold text-white shrink-0"
              style={{ backgroundColor: color }}
            >
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#010211] truncate leading-tight">{user?.full_name}</p>
              <p className="text-[11px] text-[#77767d] truncate mt-0.5">{residenceLabel}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium text-[#77767d] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/50 transition-all duration-200"
          >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#eceef0]">
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </div>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────────────────── */}
      <div className="lg:pl-[260px] flex flex-col min-h-screen relative z-10">

        {/* Sticky header */}
        <header className="sticky top-0 z-30 flex items-center h-14 px-4 sm:px-6 lg:px-8 bg-[rgba(255,255,255,0.80)] backdrop-blur-[20px] border-b border-[#c7c5cd]/30">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden mr-3 w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#eceef0] transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5 text-[#46464c]" strokeWidth={1.5} />
          </button>

          <h1 className="flex-1 text-[15px] font-semibold text-[#010211] tracking-tight">
            {title}
          </h1>

          <button
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#eceef0] transition-colors"
            aria-label="Notificaciones"
          >
            <Bell className="w-[18px] h-[18px] text-[#46464c]" strokeWidth={1.5} />
          </button>
        </header>

        {/* Content */}
        <main className="relative flex-1">
          <div className="px-4 sm:px-6 lg:px-8 py-8 pb-24 lg:pb-8 max-w-[90rem] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* ── Bottom tab bar (mobile) ─────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-center bg-[rgba(255,255,255,0.92)] backdrop-blur-[20px] border-t border-[#c7c5cd]/30 h-16">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 relative"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-1.5 w-1 h-1 rounded-full bg-[#2e5bff]" />
                )}
                <div className={cn('w-6 h-6 flex items-center justify-center', isActive ? 'text-[#2e5bff]' : 'text-[#77767d]')}>
                  <Icon className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <span className={cn('text-[10px] font-medium leading-none', isActive ? 'text-[#2e5bff]' : 'text-[#77767d]')}>
                  {label === 'Configuración' ? 'Config.' : label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
