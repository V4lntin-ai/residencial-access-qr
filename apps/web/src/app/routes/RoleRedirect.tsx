import { Navigate } from 'react-router-dom'
import { useAuthContext } from '@/modules/auth/hooks/useAuthContext'
import type { UserRole } from '@/shared/types/auth'

function getRoleHome(role: UserRole): string {
  const map: Record<UserRole, string> = {
    ADMIN: '/admin',
    GUARD: '/guardia',
    RESIDENT: '/residente',
  }
  return map[role]
}

export function RoleRedirect() {
  const { isAuthenticated, isLoading, user } = useAuthContext()

  if (isLoading) return null

  if (!isAuthenticated) return <Navigate to="/login" replace />

  return <Navigate to={getRoleHome(user!.role)} replace />
}
