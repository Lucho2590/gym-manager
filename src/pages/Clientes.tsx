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
import { Input, Select } from '@/components/ui/input'
import { EmptyRow, Table, Td, Th } from '@/components/ui/table'
import { crearCliente } from '@/data/clientes'
import { useClientesConEstado } from '@/data/estado'
import { formatFecha, nombreCompleto } from '@/lib/format'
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
  const [nuevo, setNuevo] = useState(false)
  const [pagando, setPagando] = useState<Cliente | null>(null)

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda.trim())
    return clientes.filter((c) => {
      if (filtro === 'inactivos' ? c.activo : !c.activo) return false
      if (filtro !== 'todos' && filtro !== 'inactivos' && c.estado !== filtro) return false
      if (!q) return true
      return normalizar(`${c.nombre} ${c.apellido} ${c.apellido} ${c.nombre}`).includes(q) || c.dni.includes(q)
    })
  }, [clientes, busqueda, filtro])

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
              placeholder="Buscar por nombre, apellido o DNI"
              className="pl-9"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <Select className="w-auto" value={filtro} onChange={(e) => setFiltro(e.target.value as typeof filtro)}>
            <option value="todos">Todos los activos</option>
            <option value="al_dia">Al día</option>
            <option value="por_vencer">Por vencer</option>
            <option value="vencida">Vencidos</option>
            <option value="sin_pago">Sin pagos</option>
            <option value="inactivos">Inactivos</option>
          </Select>
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Cliente</Th>
              <Th>DNI</Th>
              <Th>Plan</Th>
              <Th>Vencimiento</Th>
              <Th>Estado</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {loading && <EmptyRow cols={6}>Cargando…</EmptyRow>}
            {!loading && filtrados.length === 0 && (
              <EmptyRow cols={6}>{clientes.length === 0 ? 'Todavía no cargaste clientes.' : 'No hay clientes con ese filtro.'}</EmptyRow>
            )}
            {filtrados.map((c) => (
              <tr key={c.id} className="cursor-pointer hover:bg-zinc-50" onClick={() => navigate(`/clientes/${c.id}`)}>
                <Td>
                  <Link to={`/clientes/${c.id}`} className="font-medium" onClick={(e) => e.stopPropagation()}>
                    {nombreCompleto(c)}
                  </Link>
                  <p className="text-xs text-zinc-500">{c.telefono}</p>
                </Td>
                <Td className="tabular-nums">{c.dni}</Td>
                <Td>
                  {c.planNombre}
                  {c.titularId && <p className="text-xs text-zinc-500">Grupo de {nombreTitular(c.titularId)}</p>}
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
