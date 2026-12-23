import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/auth/AuthProvider'
import { RequireAdmin } from '@/auth/RequireAdmin'
import { AppLayout } from '@/components/layout/AppLayout'
import { Accesos } from '@/pages/Accesos'
import { ClienteDetalle } from '@/pages/ClienteDetalle'
import { Clientes } from '@/pages/Clientes'
import { Configuracion } from '@/pages/Configuracion'
import { Dashboard } from '@/pages/Dashboard'
import { Kiosco, KioscoSelector } from '@/pages/Kiosco'
import { Login } from '@/pages/Login'
import { Pagos } from '@/pages/Pagos'
import { Planes } from '@/pages/Planes'
import { Sucursales } from '@/pages/Sucursales'

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    path: '/acceso',
    element: (
      <RequireAdmin>
        <KioscoSelector />
      </RequireAdmin>
    ),
  },
  {
    path: '/acceso/:sucursalId',
    element: (
      <RequireAdmin>
        <Kiosco />
      </RequireAdmin>
    ),
  },
  {
    element: (
      <RequireAdmin>
        <AppLayout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'clientes', element: <Clientes /> },
      { path: 'clientes/:id', element: <ClienteDetalle /> },
      { path: 'planes', element: <Planes /> },
      { path: 'sucursales', element: <Sucursales /> },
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
