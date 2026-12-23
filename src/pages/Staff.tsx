import { Check, Copy, Mail, MoreHorizontal, Pencil, Plus, RotateCw, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { NavLink } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/auth/AuthProvider'
import { Avatar } from '@/components/Avatar'
import { PageHeader } from '@/components/layout/AppLayout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { EmptyRow, Table, Td, Th } from '@/components/ui/table'
import { useConfig } from '@/data/config'
import {
  actualizarRol,
  borrarRol,
  cancelarInvitacion,
  crearInvitacion,
  crearRol,
  DIAS_VALIDEZ_INVITACION,
  normalizarEmail,
  reenviarInvitacion,
  setMiembroActivo,
  setRolMiembro,
  useInvitacionesPendientes,
  useRoles,
  useStaff,
} from '@/data/staff'
import { formatDni, mostrarTelefono } from '@/lib/documentos'
import { formatFecha, nombreCompleto } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Invitacion, Rol } from '@/types'

function Tabs() {
  const clase = ({ isActive }: { isActive: boolean }) =>
    cn(
      'border-b-2 px-1 pb-2 text-sm font-medium transition-colors',
      isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-zinc-500 hover:text-zinc-800',
    )
  return (
    <div className="mb-6 flex gap-6 border-b border-zinc-200">
      <NavLink to="/staff" end className={clase}>
        Equipo
      </NavLink>
      <NavLink to="/staff/roles" className={clase}>
        Roles
      </NavLink>
    </div>
  )
}

const textoMail = (inv: Invitacion) =>
  `Hola! Te invito a sumarte al equipo de ${inv.nombreGimnasio} como ${inv.rolNombre}.\n\n` +
  `Entrá a este link con tu cuenta de Google (${inv.email}) y completá tus datos:\n${inv.link}\n\n` +
  `El link vence el ${formatFecha(inv.expiraEn)}.`

function mailto(inv: Invitacion) {
  const asunto = `Invitación al equipo de ${inv.nombreGimnasio}`
  return `mailto:${inv.email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(textoMail(inv))}`
}

async function copiarLink(inv: Invitacion) {
  await navigator.clipboard.writeText(inv.link)
  toast.success('Link de invitación copiado')
}

function EstadoMail({ inv }: { inv: Invitacion }) {
  if (inv.mail.estado === 'enviado') return <Badge variant="success">Mail enviado</Badge>
  if (inv.mail.estado === 'enviando') return <Badge>Enviando…</Badge>
  if (inv.mail.estado === 'error')
    return (
      <Badge variant="danger" title={inv.mail.error}>
        No se pudo enviar
      </Badge>
    )
  return (
    <Badge variant="warning" title="Si el envío automático no está activo, mandale el link vos (copiar o abrir en tu mail).">
      Envío pendiente
    </Badge>
  )
}

function InvitarDialog({ open, onOpenChange, roles }: { open: boolean; onOpenChange: (o: boolean) => void; roles: Rol[] }) {
  const { user, miembro } = useAuth()
  const { data: config } = useConfig()
  const { data: staff } = useStaff()
  const { data: pendientes } = useInvitacionesPendientes()
  const [email, setEmail] = useState('')
  const [rolId, setRolId] = useState('recepcion')
  const [error, setError] = useState('')
  const [creada, setCreada] = useState<Invitacion | null>(null)
  const [enviando, setEnviando] = useState(false)

  const cerrar = (o: boolean) => {
    onOpenChange(o)
    if (!o) {
      setEmail('')
      setError('')
      setCreada(null)
    }
  }

  async function invitar(e: React.FormEvent) {
    e.preventDefault()
    const mail = normalizarEmail(email)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setError('Email inválido')
    if (staff.some((m) => m.email === mail)) return setError('Esa persona ya es parte del equipo')
    if (pendientes.some((i) => i.email === mail && i.expiraEn > new Date()))
      return setError('Ya tiene una invitación pendiente. Podés reenviarla desde la lista.')
    const rol = roles.find((r) => r.id === rolId)
    if (!rol || !user) return
    setEnviando(true)
    try {
      setCreada(
        await crearInvitacion({
          email: mail,
          rol,
          nombreGimnasio: config.nombreGimnasio,
          creadaPor: { uid: user.uid, nombre: miembro ? nombreCompleto(miembro) : user.email ?? '' },
        }),
      )
    } catch (err) {
      console.error(err)
      toast.error('No se pudo crear la invitación')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={cerrar}
      title={creada ? 'Invitación creada' : 'Invitar al equipo'}
      description={
        creada
          ? undefined
          : `Le llega un mail con un link para entrar con su cuenta de Google. El link vence en ${DIAS_VALIDEZ_INVITACION} días.`
      }
    >
      {creada ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-zinc-600">
            Invitaste a <b>{creada.email}</b> como <b>{creada.rolNombre}</b>. El mail sale automáticamente cuando el envío está
            activo; si no, mandale el link vos:
          </p>
          <div className="flex gap-2">
            <Input value={creada.link} readOnly onFocus={(e) => e.target.select()} className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => copiarLink(creada)} title="Copiar link">
              <Copy />
            </Button>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" asChild>
              <a href={mailto(creada)}>
                <Mail /> Abrir en mi mail
              </a>
            </Button>
            <Button onClick={() => cerrar(false)}>Listo</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={invitar} noValidate className="flex flex-col gap-4">
          <Field label="Email (cuenta de Google)" error={error}>
            <Input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
              }}
              placeholder="nombre@gmail.com"
              autoFocus
              required
            />
          </Field>
          <Field label="Rol">
            <Select value={rolId} onValueChange={setRolId} options={roles.map((r) => ({ value: r.id, label: r.nombre, hint: r.descripcion }))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => cerrar(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={enviando}>
              <UserPlus /> {enviando ? 'Invitando…' : 'Invitar'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}

function AccionesInvitacion({ inv }: { inv: Invitacion }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="relative flex justify-end">
      <Button variant="ghost" size="icon" onClick={() => setAbierto((v) => !v)} aria-label="Acciones">
        <MoreHorizontal />
      </Button>
      {abierto && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setAbierto(false)} />
          <div className="absolute right-0 top-10 z-20 w-56 rounded-xl border border-zinc-200 bg-white p-1 text-sm shadow-lg">
            {[
              { icon: Copy, label: 'Copiar link', fn: () => copiarLink(inv) },
              { icon: Mail, label: 'Abrir en mi mail', fn: () => window.open(mailto(inv), '_self') },
              {
                icon: RotateCw,
                label: 'Reenviar mail',
                fn: async () => (await reenviarInvitacion(inv.id), toast.success('Reenvío pedido')),
              },
              {
                icon: X,
                label: 'Cancelar invitación',
                danger: true,
                fn: async () => {
                  if (!confirm(`¿Cancelar la invitación a ${inv.email}? El link deja de funcionar.`)) return
                  await cancelarInvitacion(inv.id)
                  toast.success('Invitación cancelada')
                },
              },
            ].map(({ icon: Icon, label, fn, danger }) => (
              <button
                key={label}
                className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-zinc-50', danger && 'text-red-600')}
                onClick={() => {
                  setAbierto(false)
                  void fn()
                }}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function StaffEquipo() {
  const { user } = useAuth()
  const { data: staff, loading } = useStaff()
  const { data: roles } = useRoles()
  const { data: pendientes } = useInvitacionesPendientes()
  const [invitando, setInvitando] = useState(false)
  const nombreRol = (id: string) => roles.find((r) => r.id === id)?.nombre ?? '—'
  const duenosActivos = staff.filter((m) => m.activo && m.rolId === 'dueno').length

  return (
    <>
      <PageHeader
        title="Staff"
        description="Las personas que trabajan en el gimnasio y usan la app."
        actions={
          <Button onClick={() => setInvitando(true)}>
            <UserPlus /> Invitar
          </Button>
        }
      />
      <Tabs />
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Persona</Th>
              <Th>DNI</Th>
              <Th>Teléfono</Th>
              <Th>Rol</Th>
              <Th>Estado</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {loading && <EmptyRow cols={6}>Cargando…</EmptyRow>}
            {staff.map((m) => {
              const soyYo = m.id === user?.uid
              // No se puede dejar al gimnasio sin ningún Dueño activo.
              const ultimoDueno = m.rolId === 'dueno' && m.activo && duenosActivos <= 1
              return (
                <tr key={m.id} className={m.activo ? '' : 'opacity-60'}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar miembro={m} />
                      <div className="min-w-0">
                        <p className="font-medium">
                          {nombreCompleto(m) || m.email} {soyYo && <span className="text-xs font-normal text-zinc-400">(vos)</span>}
                        </p>
                        <p className="truncate text-xs text-zinc-500">{m.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td className="tabular-nums">{m.dni ? formatDni(m.dni) : '—'}</Td>
                  <Td>{m.telefono ? mostrarTelefono(m.telefono) : '—'}</Td>
                  <Td className="w-48">
                    <Select
                      aria-label={`Rol de ${m.nombre}`}
                      value={m.rolId}
                      disabled={ultimoDueno}
                      onValueChange={async (rolId) => {
                        await setRolMiembro(m.id, rolId)
                        toast.success(`${m.nombre || m.email} ahora es ${nombreRol(rolId)}`)
                      }}
                      options={roles.map((r) => ({ value: r.id, label: r.nombre }))}
                    />
                  </Td>
                  <Td>
                    {!m.activo ? (
                      <Badge>Desactivado</Badge>
                    ) : m.perfilCompleto ? (
                      <Badge variant="success">Activo</Badge>
                    ) : (
                      <Badge variant="warning">Falta completar datos</Badge>
                    )}
                  </Td>
                  <Td className="text-right">
                    {!soyYo && !ultimoDueno && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className={m.activo ? 'text-red-600' : ''}
                        onClick={async () => {
                          if (m.activo && !confirm(`¿Desactivar a ${m.nombre || m.email}? No va a poder entrar a la app.`)) return
                          await setMiembroActivo(m.id, !m.activo)
                          toast.success(m.activo ? 'Acceso desactivado' : 'Acceso reactivado')
                        }}
                      >
                        {m.activo ? 'Desactivar' : 'Reactivar'}
                      </Button>
                    )}
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </Card>

      <Card className="mt-6">
        <CardHeader title={`Invitaciones pendientes (${pendientes.length})`} description="Todavía no entraron a aceptar." />
        <Table>
          <thead>
            <tr>
              <Th>Email</Th>
              <Th>Rol</Th>
              <Th>Mail</Th>
              <Th>Vence</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {pendientes.length === 0 && <EmptyRow cols={5}>No hay invitaciones pendientes.</EmptyRow>}
            {pendientes.map((inv) => {
              const vencida = inv.expiraEn < new Date()
              return (
                <tr key={inv.id}>
                  <Td className="font-medium">{inv.email}</Td>
                  <Td>{inv.rolNombre}</Td>
                  <Td>
                    <EstadoMail inv={inv} />
                  </Td>
                  <Td>{vencida ? <Badge variant="danger">Vencida</Badge> : formatFecha(inv.expiraEn)}</Td>
                  <Td>
                    <AccionesInvitacion inv={inv} />
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </Card>

      <InvitarDialog open={invitando} onOpenChange={setInvitando} roles={roles} />
    </>
  )
}

function RolForm({ rol, onDone }: { rol?: Rol; onDone: () => void }) {
  const [nombre, setNombre] = useState(rol?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(rol?.descripcion ?? '')
  const [guardando, setGuardando] = useState(false)
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!nombre.trim()) return
        setGuardando(true)
        try {
          const datos = { nombre: nombre.trim(), descripcion: descripcion.trim() }
          if (rol) await actualizarRol(rol.id, datos)
          else await crearRol(datos)
          toast.success('Rol guardado')
          onDone()
        } catch {
          toast.error('No se pudo guardar')
        } finally {
          setGuardando(false)
        }
      }}
    >
      <Field label="Nombre">
        <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Nutricionista, Limpieza, Encargado" autoFocus required />
      </Field>
      <Field label="Descripción (opcional)">
        <Textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : rol ? 'Guardar cambios' : 'Crear rol'}
        </Button>
      </div>
    </form>
  )
}

export function StaffRoles() {
  const { data: roles, loading } = useRoles()
  const { data: staff } = useStaff()
  const { data: pendientes } = useInvitacionesPendientes()
  const [editando, setEditando] = useState<Rol | 'nuevo' | null>(null)
  const ordenados = useMemo(
    () => [...roles].sort((a, b) => Number(b.sistema) - Number(a.sistema) || a.nombre.localeCompare(b.nombre)),
    [roles],
  )
  const enUso = (id: string) => staff.filter((m) => m.rolId === id).length + pendientes.filter((i) => i.rolId === id).length

  return (
    <>
      <PageHeader
        title="Staff"
        description="Las personas que trabajan en el gimnasio y usan la app."
        actions={
          <Button onClick={() => setEditando('nuevo')}>
            <Plus /> Nuevo rol
          </Button>
        }
      />
      <Tabs />
      <div className="mb-4 flex items-start gap-2 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-800">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        Por ahora todos los roles pueden ver y usar toda la app. Más adelante vamos a poder limitar qué ve cada uno.
      </div>
      {loading && <p className="text-zinc-500">Cargando…</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ordenados.map((r) => {
          const cantidad = staff.filter((m) => m.rolId === r.id && m.activo).length
          return (
            <Card key={r.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{r.nombre}</h3>
                {r.sistema ? <Badge variant="info">Predefinido</Badge> : <Badge>Personalizado</Badge>}
              </div>
              <p className="mt-1 text-sm text-zinc-500">{r.descripcion || 'Sin descripción'}</p>
              <p className="mt-4 flex items-center gap-1 text-sm text-zinc-600">
                <Check className="size-4 text-brand-600" /> Acceso a toda la app
              </p>
              <div className="mt-auto flex items-center justify-between pt-5">
                <span className="text-sm text-zinc-500">
                  {cantidad} {cantidad === 1 ? 'persona' : 'personas'}
                </span>
                <div className="flex gap-1">
                  {!r.sistema && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      title="Borrar rol"
                      onClick={async () => {
                        if (enUso(r.id) > 0) return toast.error('No se puede borrar: hay personas o invitaciones con este rol.')
                        if (!confirm(`¿Borrar el rol ${r.nombre}?`)) return
                        await borrarRol(r.id)
                        toast.success('Rol borrado')
                      }}
                    >
                      <Trash2 />
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => setEditando(r)}>
                    <Pencil /> Editar
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)} title={editando === 'nuevo' ? 'Nuevo rol' : 'Editar rol'}>
        {editando && <RolForm rol={editando === 'nuevo' ? undefined : editando} onDone={() => setEditando(null)} />}
      </Dialog>
    </>
  )
}
