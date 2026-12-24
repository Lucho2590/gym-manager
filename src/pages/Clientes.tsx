import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ClienteForm } from '@/components/ClienteForm'
import { EstadoBadge } from '@/components/EstadoBadge'
import { PageHeader } from '@/components/layout/AppLayout'
import { RegistrarPagoDialog } from '@/components/RegistrarPagoDialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { EmptyRow, Table, Td, Th } from '@/components/ui/table'
import { crearCliente } from '@/data/clientes'
import { useClientesConEstado } from '@/data/estado'
import { useSucursales } from '@/data/sucursales'
import { formatDni, mostrarTelefono } from '@/lib/documentos'
import { formatFecha, nombreCompleto, soloDigitos } from '@/lib/format'
import type { Cliente, EstadoCuota } from '@/types'

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export function Clientes() {
  const { data: clientes, loading } = useClientesConEstado()
  const navigate = useNavigate()
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<'todos' | EstadoCuota | 'inactivos'>('todos')
  const [sucursalId, setSucursalId] = useState('')
  const { data: sucursales } = useSucursales()
  const nombreSucursal = (id: string) => sucursales.find((s) => s.id === id)?.nombre ?? ''
  const [nuevo, setNuevo] = useState(false)
  const [pagando, setPagando] = useState<Cliente | null>(null)

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim())
    return clientes.filter((c) => {
      if (filtro === 'inactivos' ? c.activo : !c.activo) return false
      if (filtro !== 'todos' && filtro !== 'inactivos' && c.estado !== filtro) return false
      if (sucursalId && !c.sucursalIds.includes(sucursalId)) return false
      if (!q) return true
      // Si buscan números ("12.345", "223 123") se compara contra DNI y teléfono sin puntos ni espacios.
      const digitos = /^[\d.\s-]+$/.test(busqueda.trim()) ? soloDigitos(busqueda) : ''
      if (digitos) return c.dni.includes(digitos) || c.telefono.includes(digitos)
      return normalizar(`${c.nombre} ${c.apellido} ${c.apellido} ${c.nombre}`).includes(q)
    })
  }, [clientes, busqueda, filtro, sucursalId])

  const nombreTitular = (id: string) => {
    const t = clientes.find((c) => c.id === id)
    return t ? nombreCompleto(t) : ''
  }

  return (
    <>
      <PageHeader
        title="Clientes"
        description={`${clientes.filter((c) => c.activo).length} activos`}
        actions={
          <Button onClick={() => setNuevo(true)}>
            <Plus /> Nuevo cliente
          </Button>
        }
      />
      <Card>
        <div className="flex flex-wrap gap-3 border-b border-zinc-100 p-4">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <Input
              placeholder="Buscar por nombre, apellido, DNI o teléfono"
              className="pl-9"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          {sucursales.length > 1 && (
            <Select
              className="w-52"
              aria-label="Sucursal"
              value={sucursalId}
              onValueChange={setSucursalId}
              options={[{ value: '', label: 'Todas las sucursales' }, ...sucursales.map((s) => ({ value: s.id, label: s.nombre }))]}
            />
          )}
          <Select
            className="w-44"
            aria-label="Estado"
            value={filtro}
            onValueChange={(v) => setFiltro(v as typeof filtro)}
            options={[
              { value: 'todos', label: 'Todos los activos' },
              { value: 'al_dia', label: 'Al día' },
              { value: 'por_vencer', label: 'Por vencer' },
              { value: 'vencida', label: 'Vencidos' },
              { value: 'sin_pago', label: 'Sin pagos' },
              { value: 'inactivos', label: 'Inactivos' },
            ]}
          />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Cliente</Th>
              <Th>DNI</Th>
              <Th>Plan</Th>
              <Th>Sucursales</Th>
              <Th>Vencimiento</Th>
              <Th>Estado</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {loading && <EmptyRow cols={7}>Cargando…</EmptyRow>}
            {!loading && filtrados.length === 0 && (
              <EmptyRow cols={7}>{clientes.length === 0 ? 'Todavía no cargaste clientes.' : 'No hay clientes con ese filtro.'}</EmptyRow>
            )}
            {filtrados.map((c) => (
              <tr key={c.id} className="cursor-pointer hover:bg-zinc-50" onClick={() => navigate(`/clientes/${c.id}`)}>
                <Td>
                  <Link to={`/clientes/${c.id}`} className="font-medium" onClick={(e) => e.stopPropagation()}>
                    {nombreCompleto(c)}
                  </Link>
                  <p className="text-xs text-zinc-500">{mostrarTelefono(c.telefono)}</p>
                </Td>
                <Td className="tabular-nums">{formatDni(c.dni)}</Td>
                <Td>
                  {c.planNombre}
                  {c.titularId && <p className="text-xs text-zinc-500">Grupo de {nombreTitular(c.titularId)}</p>}
                </Td>
                <Td className="text-zinc-600">
                  {sucursales.length > 0 && c.sucursalIds.length === sucursales.length
                    ? 'Todas'
                    : c.sucursalIds.map(nombreSucursal).filter(Boolean).join(', ') || '—'}
                </Td>
                <Td className="tabular-nums">{formatFecha(c.fechaVencimiento)}</Td>
                <Td>{c.activo ? <EstadoBadge estado={c.estado} /> : <span className="text-xs text-zinc-500">Inactivo</span>}</Td>
                <Td className="text-right">
                  {c.activo && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation()
                        setPagando(c)
                      }}
                    >
                      Cobrar
                    </Button>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Dialog open={nuevo} onOpenChange={setNuevo} title="Nuevo cliente" className="max-w-2xl">
        <ClienteForm
          onCancel={() => setNuevo(false)}
          onSubmit={async (input) => {
            const id = await crearCliente(input)
            toast.success(`${input.nombre} quedó registrado. Registrá su primer pago para habilitar el acceso.`)
            setNuevo(false)
            navigate(`/clientes/${id}?pagar=1`)
          }}
        />
      </Dialog>
      <RegistrarPagoDialog cliente={pagando} open={!!pagando} onOpenChange={(o) => !o && setPagando(null)} />
    </>
  )
}
