import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/AppLayout'
import { RangoFechas, rangoHoy } from '@/components/RangoFechas'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { EmptyRow, Table, Td, Th } from '@/components/ui/table'
import { useAccesos } from '@/data/accesos'
import { useSucursales } from '@/data/sucursales'
import { etiquetaMotivo } from '@/lib/etiquetas'
import { formatDni } from '@/lib/documentos'
import { formatFechaHora } from '@/lib/format'

export function Accesos() {
  const [rango, setRango] = useState(rangoHoy)
  const [resultado, setResultado] = useState<'' | 'permitido' | 'denegado'>('')
  const [sucursalId, setSucursalId] = useState('')
  const { data: sucursales } = useSucursales()
  const { data: todos, loading, error } = useAccesos(rango.desde, rango.hasta)
  const data = sucursalId ? todos.filter((a) => a.sucursalId === sucursalId) : todos
  const accesos = resultado ? data.filter((a) => a.resultado === resultado) : data
  const permitidos = data.filter((a) => a.resultado === 'permitido').length

  return (
    <>
      <PageHeader title="Accesos" description="Cada vez que alguien tipea su DNI en el molino." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <RangoFechas value={rango} onChange={setRango} />
        <p className="text-sm text-zinc-500">
          {permitidos} ingresos · {data.length - permitidos} rechazos
        </p>
      </div>
      <Card>
        <div className="flex justify-end gap-2 border-b border-zinc-100 p-3">
          <Select
            className="w-52"
            aria-label="Sucursal"
            value={sucursalId}
            onValueChange={setSucursalId}
            options={[{ value: '', label: 'Todas las sucursales' }, ...sucursales.map((s) => ({ value: s.id, label: s.nombre }))]}
          />
          <Select
            className="w-44"
            aria-label="Resultado"
            value={resultado}
            onValueChange={(v) => setResultado(v as typeof resultado)}
            options={[
              { value: '', label: 'Todos' },
              { value: 'permitido', label: 'Solo ingresos' },
              { value: 'denegado', label: 'Solo rechazos' },
            ]}
          />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Fecha y hora</Th>
              <Th>Sucursal</Th>
              <Th>Cliente</Th>
              <Th>DNI</Th>
              <Th>Resultado</Th>
            </tr>
          </thead>
          <tbody>
            {loading && <EmptyRow cols={5}>Cargando…</EmptyRow>}
            {error && <EmptyRow cols={5}>No se pudieron cargar los accesos.</EmptyRow>}
            {!loading && !error && accesos.length === 0 && <EmptyRow cols={5}>Sin movimientos en este período.</EmptyRow>}
            {accesos.map((a) => (
              <tr key={a.id}>
                <Td className="tabular-nums">{formatFechaHora(a.fecha)}</Td>
                <Td>{a.sucursalNombre || '—'}</Td>
                <Td>
                  {a.clienteId ? (
                    <Link to={`/clientes/${a.clienteId}`} className="font-medium hover:underline">
                      {a.clienteNombre}
                    </Link>
                  ) : (
                    <span className="text-zinc-400">—</span>
                  )}
                </Td>
                <Td className="tabular-nums">{formatDni(a.dni)}</Td>
                <Td>
                  <Badge variant={a.resultado === 'permitido' ? 'success' : 'danger'}>{etiquetaMotivo(a.motivo)}</Badge>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  )
}
