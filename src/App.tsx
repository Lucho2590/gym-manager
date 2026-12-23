import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/auth/AuthProvider'
import { RequireStaff } from '@/auth/RequireStaff'
import { AppLayout } from '@/components/layout/AppLayout'
import { Accesos } from '@/pages/Accesos'
import { ClienteDetalle } from '@/pages/ClienteDetalle'
import { Clientes } from '@/pages/Clientes'
import { Configuracion } from '@/pages/Configuracion'
import { Dashboard } from '@/pages/Dashboard'
import { Invitacion } from '@/pages/Invitacion'
import { Kiosco, KioscoSelector } from '@/pages/Kiosco'
import { Login } from '@/pages/Login'
import { Pagos } from '@/pages/Pagos'
import { Planes } from '@/pages/Planes'
import { StaffEquipo, StaffRoles } from '@/pages/Staff'
import { Sucursales } from '@/pages/Sucursales'

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/invitacion/:id', element: <Invitacion /> },
  {
    path: '/acceso',
    element: (
      <RequireStaff>
        <KioscoSelector />
      </RequireStaff>
    ),
  },
  {
    path: '/acceso/:sucursalId',
    element: (
      <RequireStaff>
        <Kiosco />
      </RequireStaff>
    ),
  },
  {
    element: (
      <RequireStaff>
        <AppLayout />
      </RequireStaff>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'clientes', element: <Clientes /> },
      { path: 'clientes/:id', element: <ClienteDetalle /> },
      { path: 'planes', element: <Planes /> },
      { path: 'sucursales', element: <Sucursales /> },
      { path: 'staff', element: <StaffEquipo /> },
      { path: 'staff/roles', element: <StaffRoles /> },
      { path: 'pagos', element: <Pagos /> },
      { path: 'accesos', element: <Accesos /> },
      { path: 'configuracion', element: <Configuracion /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster richColors position="top-right" />
    </AuthProvider>
  )
}
