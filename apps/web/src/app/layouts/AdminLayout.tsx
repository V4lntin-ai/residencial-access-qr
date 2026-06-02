import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, Home, QrCode, BarChart3, LogOut, ShieldCheck, Menu, Bell } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import { cn } from '@/shared/lib/utils'

const navItems = [
  { to: '/admin',              icon: LayoutDashboard, label: 'Dashboard',    end: true },
  { to: '/admin/accesos',      icon: QrCode,          label: 'Accesos'              },
  { to: '/admin/usuarios',     icon: Users,           label: 'Usuarios'             },
  { to: '/admin/domicilios',   icon: Home,            label: 'Domicilios'           },
  { to: '/admin/estadisticas', icon: BarChart3,       label: 'Estadísticas'         },
]

const pageTitles: Record<string, string> = {
  '/admin':              'Dashboard',
  '/admin/accesos':      'Accesos',
  '/admin/usuarios':     'Usuarios',
  '/admin/domicilios':   'Domicilios',
  '/admin/estadisticas': 'Estadísticas',
}

export function AdminLayout() {
  const { user, logout } = useAuthContext()
  const navigate  = useNavigate()
  const location  = useLocation()
  const [isOpen, setIsOpen] = useState(false)

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const initials = user?.full_name
    .split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() ?? '?'

  const title = pageTitles[location.pathname] ?? 'Admin'

  return (
    <div className="light-root min-h-screen bg-[#f7f9fb] flex">
      {/* Dot grid */}
      <div className="fixed inset-0 bg-dot-pattern opacity-50 pointer-events-none z-0" aria-hidden />
      {/* Ambient orb */}
      <div className="fixed -top-64 -right-64 w-[700px] h-[700px] rounded-full bg-[#2e5bff]/4 blur-[140px] pointer-events-none z-0" />

      {/* Mobile backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="md:hidden fixed inset-0 bg-[#010211]/20 backdrop-blur-sm z-40"
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full w-[260px] z-40 flex flex-col',
          'bg-[rgba(255,255,255,0.94)] backdrop-blur-[40px]',
          'border-r border-white/50 shadow-[4px_0_40px_rgba(26,28,46,0.06)]',
          'transition-transform duration-300 ease-out md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Brand */}
        <div className="px-5 py-5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-[0.75rem] bg-[#1a1c2e] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-white" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-[#010211] tracking-tight leading-none">AccessQR</p>
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#77767d] mt-0.5">
              Administrador
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-all duration-150',
                  isActive
                    ? 'text-[#010211]'
                    : 'text-[#46464c] hover:text-[#010211] hover:bg-[#eceef0]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div
                      layoutId="adminActiveIndicator"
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
                    <Icon
                      className={cn('w-4 h-4', isActive ? 'text-white' : 'text-[#46464c]')}
                      strokeWidth={1.5}
                    />
                  </div>
                  <span className="relative z-10">{label}</span>
                  {isActive && (
                    <div className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-[#2e5bff]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div className="px-3 pb-5 pt-3 border-t border-[#c7c5cd]/40 space-y-1">
          <div className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#eceef0]/70">
            <div className="w-8 h-8 rounded-full bg-[#1a1c2e] flex items-center justify-center shrink-0">
              <span className="text-[11px] font-semibold text-white">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-[#010211] truncate">{user?.full_name}</p>
              <p className="text-[11px] text-[#77767d] truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold text-[#77767d] hover:text-[#ba1a1a] hover:bg-[rgba(186,26,26,0.06)] transition-all"
          >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#eceef0]">
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </div>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Main area ────────────────────────────────────────────────── */}
      <div className="md:pl-[260px] flex-1 flex flex-col min-h-screen relative z-10">

        {/* Sticky header */}
        <header className="sticky top-0 z-30 flex items-center h-14 px-4 sm:px-6 lg:px-8 bg-[rgba(255,255,255,0.80)] backdrop-blur-[20px] border-b border-[#c7c5cd]/30 shrink-0">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden mr-3 w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#eceef0] transition-colors"
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5 text-[#46464c]" strokeWidth={1.5} />
          </button>

          <h1 className="flex-1 text-[15px] font-semibold text-[#010211] tracking-tight">{title}</h1>

          <button
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#eceef0] transition-colors"
            aria-label="Notificaciones"
          >
            <Bell className="w-[18px] h-[18px] text-[#46464c]" strokeWidth={1.5} />
          </button>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6 overflow-auto">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 flex items-center bg-[rgba(255,255,255,0.92)] backdrop-blur-[20px] border-t border-[#c7c5cd]/30 h-16">
          {navItems.map(({ to, icon: Icon, label, end }) => (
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
                    {label === 'Estadísticas' ? 'Stats' : label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
