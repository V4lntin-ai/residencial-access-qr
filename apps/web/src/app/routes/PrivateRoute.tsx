import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import type { UserRole } from '@/shared/types/auth'

interface PrivateRouteProps {
  allowedRoles?: UserRole[]
}

export function PrivateRoute({ allowedRoles }: PrivateRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuthContext()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f1a]">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHome(user.role)} replace />
  }

  return <Outlet />
}

function getRoleHome(role: UserRole): string {
  const map: Record<UserRole, string> = {
    ADMIN: '/admin',
    GUARD: '/guardia',
    RESIDENT: '/residente',
  }
  return map[role]
}
