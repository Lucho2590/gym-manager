import { CheckCircle2, Clock, MailWarning, UsersRound, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { separarNombre, useAuth } from '@/auth/AuthProvider'
import { PantallaCarga, PantallaCentrada } from '@/auth/RequireStaff'
import { GoogleButton } from '@/components/GoogleButton'
import { PerfilStaffForm } from '@/components/PerfilStaffForm'
import { Button } from '@/components/ui/button'
import { aceptarInvitacion, leerInvitacion, type ResultadoLectura } from '@/data/staff'
import { formatFecha } from '@/lib/format'

function Mensaje({ icono, titulo, children }: { icono: React.ReactNode; titulo: string; children?: React.ReactNode }) {
  return (
    <PantallaCentrada>
      <div className="text-center">
        {icono}
        <h1 className="mt-4 text-xl font-semibold">{titulo}</h1>
        <div className="mt-2 text-sm text-zinc-600">{children}</div>
      </div>
    </PantallaCentrada>
  )
}

/** /invitacion/:id — el link que recibe por mail alguien invitado al staff. */
export function Invitacion() {
  const { id = '' } = useParams()
  const { user, estado, entrarConGoogle, salir } = useAuth()
  const navigate = useNavigate()
  const [lectura, setLectura] = useState<ResultadoLectura | null>(null)
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    setLectura(null)
    if (!user || estado === 'ok' || estado === 'cargando') return
    let vigente = true
    leerInvitacion(id).then((r) => vigente && setLectura(r))
    return () => {
      vigente = false
    }
  }, [id, user, estado])

  async function google() {
    setEntrando(true)
    try {
      await entrarConGoogle()
    } catch (e) {
      const code = (e as { code?: string })?.code ?? ''
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') toast.error('No pudimos entrar con Google')
    } finally {
      setEntrando(false)
    }
  }

  if (estado === 'cargando') return <PantallaCarga />

  if (estado === 'sin_sesion') {
    return (
      <Mensaje icono={<UsersRound className="mx-auto size-12 text-brand-600" />} titulo="Te invitaron a sumarte al equipo">
        <p>Entrá con la cuenta de Google a la que te llegó la invitación para aceptarla.</p>
        <GoogleButton className="mt-6 w-full" onClick={google} disabled={entrando} />
      </Mensaje>
    )
  }

  if (estado === 'ok') {
    return (
      <Mensaje icono={<CheckCircle2 className="mx-auto size-12 text-brand-600" />} titulo="Ya sos parte del equipo">
        <Button asChild className="mt-6">
          <Link to="/">Ir a la app</Link>
        </Button>
      </Mensaje>
    )
  }

  if (!lectura) return <PantallaCarga />

  if (lectura.tipo === 'no_es_para_vos') {
    return (
      <Mensaje icono={<MailWarning className="mx-auto size-12 text-amber-500" />} titulo="Esta invitación no es para esta cuenta">
        <p>
          Entraste como <b>{user?.email}</b>. Entrá con la cuenta de Google a la que te mandaron la invitación (o el link no es
          válido).
        </p>
        <Button variant="outline" className="mt-6" onClick={async () => (await salir(), google())}>
          Usar otra cuenta de Google
        </Button>
      </Mensaje>
    )
  }

  if (lectura.tipo === 'vencida') {
    return (
      <Mensaje icono={<Clock className="mx-auto size-12 text-amber-500" />} titulo="La invitación venció">
        Venció el {formatFecha(lectura.invitacion.expiraEn)}. Pedile a {lectura.invitacion.creadaPorNombre || 'quien te invitó'} que te
        mande una nueva.
      </Mensaje>
    )
  }

  if (lectura.tipo === 'cancelada' || lectura.tipo === 'aceptada') {
    return (
      <Mensaje icono={<XCircle className="mx-auto size-12 text-red-500" />} titulo={lectura.tipo === 'cancelada' ? 'La invitación fue cancelada' : 'Esta invitación ya se usó'}>
        Si necesitás entrar, pedile una invitación nueva al dueño del gimnasio.
      </Mensaje>
    )
  }

  const inv = lectura.invitacion
  const desdeGoogle = separarNombre(user?.displayName)
  return (
    <PantallaCentrada>
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Bienvenido/a a {inv.nombreGimnasio || 'el equipo'}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {inv.creadaPorNombre ? `${inv.creadaPorNombre} te invitó` : 'Te invitaron'} como <b>{inv.rolNombre}</b>. Completá tus datos
          para terminar.
        </p>
      </div>
      <PerfilStaffForm
        email={user?.email ?? ''}
        inicial={desdeGoogle}
        textoBoton="Unirme al equipo"
        onSubmit={async (perfil) => {
          if (!user) return
          try {
            await aceptarInvitacion(inv, { uid: user.uid, email: user.email ?? '', fotoUrl: user.photoURL ?? '' }, perfil)
            toast.success(`¡Listo! Ya sos parte de ${inv.nombreGimnasio || 'el equipo'}.`)
            navigate('/', { replace: true })
          } catch (e) {
            console.error(e)
            toast.error('No se pudo aceptar la invitación. Puede que haya vencido o la hayan cancelado.')
          }
        }}
      />
    </PantallaCentrada>
  )
}
