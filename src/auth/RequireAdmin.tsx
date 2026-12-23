import { ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from './AuthProvider'

export function PantallaCarga() {
  return (
    <div className="flex h-full items-center justify-center text-zinc-400">
      <div className="size-8 animate-spin rounded-full border-2 border-zinc-300 border-t-brand-600" />
    </div>
  )
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, esAdmin, loading, salir } = useAuth()
  const location = useLocation()
  if (loading) return <PantallaCarga />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!esAdmin) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto size-10 text-amber-500" />
          <h1 className="mt-4 text-lg font-semibold">Tu usuario no está habilitado</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Pedile al administrador que cree el documento <code className="rounded bg-zinc-100 px-1">admins/{user.uid}</code> en
            Firestore.
          </p>
          <p className="mt-2 break-all text-xs text-zinc-400">UID: {user.uid}</p>
          <Button variant="outline" className="mt-6" onClick={salir}>
            Cerrar sesión
          </Button>
        </div>
      </div>
    )
  }
  return children
}
