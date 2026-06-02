import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/modules/auth/AuthContext'
import { PrivateRoute } from '@/app/routes/PrivateRoute'
import { RoleRedirect } from '@/app/routes/RoleRedirect'
import { LoginPage } from '@/modules/auth/pages/LoginPage'
import { RegisterPage } from '@/modules/auth/pages/RegisterPage'
import { ResidentLayout } from '@/app/layouts/ResidentLayout'
import { GuardLayout } from '@/app/layouts/GuardLayout'
import { AdminLayout } from '@/app/layouts/AdminLayout'
import { ResidentDashboard } from '@/modules/resident/pages/ResidentDashboard'
import { VisitorsPage } from '@/modules/resident/pages/VisitorsPage'
import { NewAccessPage } from '@/modules/resident/pages/NewAccessPage'
import { HistorialPage } from '@/modules/resident/pages/HistorialPage'
import { ConfigPage } from '@/modules/resident/pages/ConfigPage'
import { VisitorDetailPage } from '@/modules/resident/pages/VisitorDetailPage'
import { GuardScanner } from '@/modules/guard/pages/GuardScanner'
import { GuardHistory } from '@/modules/guard/pages/GuardHistory'
import { AdminDashboard } from '@/modules/admin/pages/AdminDashboard'
import { AccessesPage } from '@/modules/admin/pages/AccessesPage'
import { UsersPage } from '@/modules/admin/pages/UsersPage'
import { ResidencesPage } from '@/modules/admin/pages/ResidencesPage'
import { StatsPage } from '@/modules/admin/pages/StatsPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Raíz → redirige según rol */}
          <Route index element={<RoleRedirect />} />

          {/* Auth público */}
          <Route path="login"    element={<LoginPage />} />
          <Route path="registro" element={<RegisterPage />} />

          {/* Panel Residente */}
          <Route element={<PrivateRoute allowedRoles={['RESIDENT']} />}>
            <Route path="residente" element={<ResidentLayout />}>
              <Route index element={<ResidentDashboard />} />
              <Route path="nuevo-acceso"  element={<NewAccessPage />} />
              <Route path="visitantes"    element={<VisitorsPage />} />
              <Route path="visitantes/:id" element={<VisitorDetailPage />} />
              <Route path="historial"     element={<HistorialPage />} />
              <Route path="configuracion" element={<ConfigPage />} />
            </Route>
          </Route>

          {/* Panel Guardia */}
          <Route element={<PrivateRoute allowedRoles={['GUARD']} />}>
            <Route path="guardia" element={<GuardLayout />}>
              <Route index element={<GuardScanner />} />
              <Route path="historial" element={<GuardHistory />} />
            </Route>
          </Route>

          {/* Panel Admin */}
          <Route element={<PrivateRoute allowedRoles={['ADMIN']} />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="accesos"      element={<AccessesPage />} />
              <Route path="usuarios"     element={<UsersPage />} />
              <Route path="domicilios"   element={<ResidencesPage />} />
              <Route path="estadisticas" element={<StatsPage />} />
            </Route>
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<RoleRedirect />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
