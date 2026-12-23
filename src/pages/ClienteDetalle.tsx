import { ArrowLeft, CalendarCog, Pencil, Power, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { BotonWhatsapp } from '@/components/AccionesCliente'
import { ClienteForm } from '@/components/ClienteForm'
import { EstadoBadge } from '@/components/EstadoBadge'
import { RegistrarPagoDialog } from '@/components/RegistrarPagoDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { EmptyRow, Table, Td, Th } from '@/components/ui/table'
import { useAccesosCliente } from '@/data/accesos'
import { actualizarCliente, setClienteActivo, setVencimiento, useCliente, useIntegrantes } from '@/data/clientes'
import { useConfig } from '@/data/config'
import { conEstado } from '@/data/estado'
import { usePagosCliente } from '@/data/pagos'
import { usePlanes } from '@/data/planes'
import { useSucursales } from '@/data/sucursales'
import { formatDni, mostrarTelefono } from '@/lib/documentos'
import { aInputFecha, deInputFecha, edad, formatFecha, formatFechaHora, formatPesos, nombreCompleto } from '@/lib/format'
import { etiquetaMotivo } from '@/lib/etiquetas'

function Dato({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
      <dd className="mt-0.5 font-medium">{children || '—'}</dd>
    </div>
  )
}

export function ClienteDetalle() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { data: cliente, loading } = useCliente(id)
  const titular = useCliente(cliente?.titularId ?? undefined)
  const integrantes = useIntegrantes(cliente && !cliente.titularId ? cliente.id : undefined)
  const pagos = usePagosCliente(cliente?.titularId ? cliente.titularId : id)
  const accesos = useAccesosCliente(id)
  const { data: config } = useConfig()
  const { data: planes } = usePlanes()
  const { data: sucursales } = useSucursales()
  const [editando, setEditando] = useState(false)
  const [pagando, setPagando] = useState(false)
  const [ajustando, setAjustando] = useState(false)
  const [nuevaFecha, setNuevaFecha] = useState('')

  // Al crear un cliente venimos con ?pagar=1 para registrar el primer pago.
  useEffect(() => {
    if (params.get('pagar') && cliente) {
      setPagando(true)
      setParams({}, { replace: true })
    }
  }, [params, cliente, setParams])

  if (loading) return <p className="text-zinc-500">Cargando…</p>
  if (!cliente) {
    return (
      <div>
        <p>No encontramos el cliente.</p>
        <Link to="/clientes" className="text-brand-700 underline">
          Volver a clientes
        </Link>
      </div>
    )
  }

  const { estado } = conEstado(cliente, config)
  const plan = planes.find((p) => p.id === cliente.planId)

  return (
    <>
      <Link to="/clientes" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800">
        <ArrowLeft className="size-4" /> Clientes
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{nombreCompleto(cliente)}</h1>
            {cliente.activo ? <EstadoBadge estado={estado} /> : <Badge>Inactivo</Badge>}
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            DNI {formatDni(cliente.dni)} · Cliente desde {formatFecha(cliente.fechaAlta)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {cliente.activo && <BotonWhatsapp cliente={cliente} estado={estado} gimnasio={config.nombreGimnasio} />}
          <Button variant="outline" onClick={() => setEditando(true)}>
            <Pencil /> Editar
          </Button>
          {cliente.activo && (
            <Button onClick={() => setPagando(true)}>
              <Wallet /> Registrar pago
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Datos" />
          <dl className="grid gap-4 p-5">
            <Dato label="Teléfono">{mostrarTelefono(cliente.telefono)}</Dato>
            <Dato label="Email">{cliente.email}</Dato>
            <Dato label="Fecha de nacimiento">
              {cliente.fechaNacimiento && (
                <>
                  {formatFecha(cliente.fechaNacimiento)}{' '}
                  <span className="font-normal text-zinc-500">({edad(cliente.fechaNacimiento)} años)</span>
                </>
              )}
            </Dato>
            <Dato label="Plan">
              {cliente.planNombre}
              {plan && <span className="block text-sm font-normal text-zinc-500">{formatPesos(plan.precio)} por mes</span>}
            </Dato>
            <Dato label="Sucursales habilitadas">
              {sucursales
                .filter((s) => cliente.sucursalIds.includes(s.id))
                .map((s) => s.nombre)
                .join(', ')}
            </Dato>
            {cliente.titularId && (
              <Dato label="Grupo familiar">
                Integrante de{' '}
                {titular.data ? (
                  <Link to={`/clientes/${titular.data.id}`} className="underline">
                    {nombreCompleto(titular.data)}
                  </Link>
                ) : (
                  '…'
                )}
              </Dato>
            )}
            {integrantes.data.length > 0 && (
              <Dato label="Integrantes del grupo">
                <ul className="font-normal">
                  {integrantes.data.map((i) => (
                    <li key={i.id}>
                      <Link to={`/clientes/${i.id}`} className="underline">
                        {nombreCompleto(i)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Dato>
            )}
            <Dato label="Vencimiento">
              <span className="flex items-center gap-2">
                {formatFecha(cliente.fechaVencimiento)}
                {!cliente.titularId && (
                  <button
                    className="text-zinc-400 hover:text-zinc-700"
                    title="Ajustar vencimiento a mano"
                    onClick={() => {
                      setNuevaFecha(cliente.fechaVencimiento ? aInputFecha(cliente.fechaVencimiento) : aInputFecha(new Date()))
                      setAjustando(true)
                    }}
                  >
                    <CalendarCog className="size-4" />
                  </button>
                )}
              </span>
            </Dato>
            {cliente.notas && <Dato label="Notas">{<span className="whitespace-pre-wrap font-normal">{cliente.notas}</span>}</Dato>}
          </dl>
          <div className="border-t border-zinc-100 p-4">
            <Button
              variant="ghost"
              size="sm"
              className={cliente.activo ? 'text-red-600' : ''}
              onClick={async () => {
                const ok = confirm(
                  cliente.activo
                    ? `¿Dar de baja a ${cliente.nombre}? No va a poder pasar por el molino. Sus pagos quedan guardados.`
                    : `¿Reactivar a ${cliente.nombre}?`,
                )
                if (!ok) return
                await setClienteActivo(cliente.id, !cliente.activo)
                toast.success(cliente.activo ? 'Cliente dado de baja' : 'Cliente reactivado')
              }}
            >
              <Power /> {cliente.activo ? 'Dar de baja' : 'Reactivar'}
            </Button>
          </div>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="Pagos"
              description={cliente.titularId ? 'Pagos del titular del grupo familiar.' : `${pagos.data.length} registrados`}
            />
            <Table>
              <thead>
                <tr>
                  <Th>Fecha</Th>
                  <Th>Monto</Th>
                  <Th>Medio</Th>
                  <Th>Cubre hasta</Th>
                  <Th>Nota</Th>
                </tr>
              </thead>
              <tbody>
                {pagos.data.length === 0 && <EmptyRow cols={5}>Sin pagos registrados.</EmptyRow>}
                {pagos.data.map((p) => (
                  <tr key={p.id}>
                    <Td className="tabular-nums">{formatFecha(p.fecha)}</Td>
                    <Td className="font-medium tabular-nums">
                      {formatPesos(p.monto)} {p.proporcional && <Badge variant="info">proporcional</Badge>}
                    </Td>
                    <Td>{p.medioPago}</Td>
                    <Td className="tabular-nums">{formatFecha(p.periodoHasta)}</Td>
                    <Td className="max-w-48 truncate text-zinc-500" title={p.nota}>
                      {p.nota}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          <Card>
            <CardHeader title="Últimos ingresos" />
            <Table>
              <thead>
                <tr>
                  <Th>Fecha y hora</Th>
                  <Th>Sucursal</Th>
                  <Th>Resultado</Th>
                </tr>
              </thead>
              <tbody>
                {accesos.data.length === 0 && <EmptyRow cols={3}>Todavía no pasó por el molino.</EmptyRow>}
                {accesos.data.map((a) => (
                  <tr key={a.id}>
                    <Td className="tabular-nums">{formatFechaHora(a.fecha)}</Td>
                    <Td>{a.sucursalNombre || '—'}</Td>
                    <Td>
                      <Badge variant={a.resultado === 'permitido' ? 'success' : 'danger'}>{etiquetaMotivo(a.motivo)}</Badge>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
      </div>

      <Dialog open={editando} onOpenChange={setEditando} title="Editar cliente" className="max-w-2xl">
        <ClienteForm
          cliente={cliente}
          onCancel={() => setEditando(false)}
          onSubmit={async (input) => {
            await actualizarCliente(cliente, input)
            toast.success('Cambios guardados')
            setEditando(false)
          }}
        />
      </Dialog>

      <Dialog
        open={ajustando}
        onOpenChange={setAjustando}
        title="Ajustar vencimiento"
        description="Para casos especiales (congelar la cuota, días de regalo, corregir un error). No registra un pago."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            const fecha = deInputFecha(nuevaFecha)
            await setVencimiento(cliente.id, fecha)
            // El grupo familiar comparte el vencimiento del titular.
            await Promise.all(integrantes.data.map((i) => setVencimiento(i.id, fecha)))
            toast.success(`Nuevo vencimiento: ${formatFecha(fecha)}`)
            setAjustando(false)
          }}
        >
          <Field label="Nuevo vencimiento">
            <Input type="date" value={nuevaFecha} onChange={(e) => setNuevaFecha(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAjustando(false)}>
              Cancelar
            </Button>
            <Button type="submit">Guardar</Button>
          </div>
        </form>
      </Dialog>

      <RegistrarPagoDialog cliente={cliente} open={pagando} onOpenChange={setPagando} />
    </>
  )
}
