import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { ScanLine, ClipboardList, LogOut, ShieldCheck } from 'lucide-react'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import { cn } from '@/shared/lib/utils'

const navItems = [
  { to: '/guardia',           icon: ScanLine,      label: 'Guardia',  end: true },
  { to: '/guardia/historial', icon: ClipboardList, label: 'Historial' },
]

export function GuardLayout() {
  const { user, logout } = useAuthContext()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const initials = user?.full_name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() ?? '?'

  return (
    <div className="light-root min-h-screen bg-[#f7f9fb] flex flex-col">
      {/* Dot grid */}
      <div className="fixed inset-0 bg-dot-pattern opacity-50 pointer-events-none z-0" aria-hidden />
      {/* Ambient orb */}
      <div className="fixed top-0 right-0 w-[600px] h-[400px] rounded-full bg-[#2e5bff]/5 blur-[140px] pointer-events-none z-0" aria-hidden />

      {/* Header */}
      <header className="sticky top-0 z-30 h-14 px-5 flex items-center justify-between shrink-0 bg-[rgba(255,255,255,0.80)] backdrop-blur-[20px] border-b border-[#c7c5cd]/30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[0.625rem] bg-[#1a1c2e] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-white" strokeWidth={1.5} />
          </div>
          <div>
            <span className="text-[14px] font-semibold text-[#010211] tracking-tight">AccessQR</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-[12px] font-semibold text-[#010211] leading-none">{user?.full_name}</p>
            <p className="text-[11px] text-[#77767d] mt-0.5">Guardia</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#1a1c2e] flex items-center justify-center">
            <span className="text-[11px] font-semibold text-white">{initials}</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-[#77767d] hover:text-[#010211] transition-colors p-1.5 rounded-xl hover:bg-[#eceef0]"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 overflow-auto relative z-10">
        <Outlet />
      </main>

      {/* Bottom nav */}
      <nav className="sticky bottom-0 z-30 flex shrink-0 bg-[rgba(255,255,255,0.92)] backdrop-blur-[20px] border-t border-[#c7c5cd]/30">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center gap-1 py-3 text-[11px] font-semibold transition-colors',
                isActive ? 'text-[#2e5bff]' : 'text-[#77767d]',
              )
            }
          >
            <Icon className="w-5 h-5" strokeWidth={1.5} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
