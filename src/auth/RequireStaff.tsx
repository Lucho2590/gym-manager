import { Ban, ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { toast } from 'sonner'
import { PerfilStaffForm } from '@/components/PerfilStaffForm'
import { Button } from '@/components/ui/button'
import { guardarMiPerfil } from '@/data/staff'
import { separarNombre, useAuth } from './AuthProvider'

export function PantallaCarga() {
  return (
    <div className="flex h-full items-center justify-center text-zinc-400">
      <div className="size-8 animate-spin rounded-full border-2 border-zinc-300 border-t-brand-600" />
    </div>
  )
}

export function PantallaCentrada({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full items-center justify-center bg-zinc-900 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-xl">{children}</div>
    </div>
  )
}

function SinAcceso({ icono, titulo, texto }: { icono: ReactNode; titulo: string; texto: ReactNode }) {
  const { user, salir } = useAuth()
  return (
    <PantallaCentrada>
      <div className="text-center">
        {icono}
        <h1 className="mt-4 text-lg font-semibold">{titulo}</h1>
        <p className="mt-2 text-sm text-zinc-600">{texto}</p>
        <p className="mt-3 text-xs text-zinc-400">Entraste como {user?.email}</p>
        <Button variant="outline" className="mt-6" onClick={salir}>
          Usar otra cuenta
        </Button>
      </div>
    </PantallaCentrada>
  )
}

/** Primer ingreso de alguien migrado o con datos faltantes: completa DNI, teléfono y fecha de nacimiento. */
function CompletarPerfil() {
  const { user, miembro } = useAuth()
  if (!user || !miembro) return null
  const desdeGoogle = separarNombre(user.displayName)
  return (
    <PantallaCentrada>
      <h1 className="text-xl font-semibold">¡Hola{miembro.nombre ? `, ${miembro.nombre}` : ''}!</h1>
      <p className="mb-6 mt-1 text-sm text-zinc-500">Antes de seguir, completá tus datos.</p>
      <PerfilStaffForm
        email={user.email ?? miembro.email}
        inicial={{
          nombre: miembro.nombre || desdeGoogle.nombre,
          apellido: miembro.apellido || desdeGoogle.apellido,
          dni: miembro.dni,
          telefono: miembro.telefono,
          fechaNacimiento: miembro.fechaNacimiento ?? undefined,
        }}
        textoBoton="Guardar y entrar"
        onSubmit={async (datos) => {
          try {
            await guardarMiPerfil(user.uid, { ...datos, fotoUrl: miembro.fotoUrl || user.photoURL || '' })
          } catch (e) {
            console.error(e)
            toast.error('No se pudieron guardar tus datos')
          }
        }}
      />
    </PantallaCentrada>
  )
}

export function RequireStaff({ children }: { children: ReactNode }) {
  const { estado } = useAuth()
  const location = useLocation()
  switch (estado) {
    case 'cargando':
      return <PantallaCarga />
    case 'sin_sesion':
      return <Navigate to="/login" replace state={{ from: location.pathname }} />
    case 'sin_acceso':
      return (
        <SinAcceso
          icono={<ShieldAlert className="mx-auto size-10 text-amber-500" />}
          titulo="Tu cuenta no tiene acceso"
          texto="Para entrar necesitás una invitación. Pedile al dueño del gimnasio que te invite desde Staff, y abrí el link que te llegue por mail."
        />
      )
    case 'inactivo':
      return (
        <SinAcceso
          icono={<Ban className="mx-auto size-10 text-red-500" />}
          titulo="Tu acceso está desactivado"
          texto="Si es un error, hablá con el dueño del gimnasio."
        />
      )
    case 'perfil_incompleto':
      return <CompletarPerfil />
    default:
      return children
  }
}
