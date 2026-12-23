import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/AppLayout'
import { RangoFechas, rangoMes } from '@/components/RangoFechas'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { EmptyRow, Table, Td, Th } from '@/components/ui/table'
import { usePagos } from '@/data/pagos'
import { formatFecha, formatFechaHora, formatPesos } from '@/lib/format'
import type { Pago } from '@/types'

function exportarCsv(pagos: Pago[]) {
  const filas = [
    ['Fecha', 'Cliente', 'Plan', 'Monto', 'Medio de pago', 'Cubre hasta', 'Proporcional', 'Nota'],
    ...pagos.map((p) => [
      formatFechaHora(p.fecha),
      p.clienteNombre,
      p.planNombre,
      String(p.monto),
      p.medioPago,
      formatFecha(p.periodoHasta),
      p.proporcional ? 'Sí' : 'No',
      p.nota,
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `pagos-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function Pagos() {
  const [rango, setRango] = useState(rangoMes)
  const [medio, setMedio] = useState('')
  const { data, loading, error } = usePagos(rango.desde, rango.hasta)

  const pagos = medio ? data.filter((p) => p.medioPago === medio) : data
  const { total, porMedio } = useMemo(() => {
    const porMedio = new Map<string, number>()
    let total = 0
    for (const p of data) {
      total += p.monto
      porMedio.set(p.medioPago, (porMedio.get(p.medioPago) ?? 0) + p.monto)
    }
    return { total, porMedio: [...porMedio].sort((a, b) => b[1] - a[1]) }
  }, [data])

  return (
    <>
      <PageHeader
        title="Pagos"
        description="Todos los cobros registrados."
        actions={
          <Button variant="outline" onClick={() => exportarCsv(pagos)} disabled={pagos.length === 0}>
            <Download /> Exportar CSV
          </Button>
        }
      />
      <div className="mb-4">
        <RangoFechas value={rango} onChange={setRango} />
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-zinc-500">Total ({data.length} pagos)</p>
          <p className="text-2xl font-semibold tracking-tight">{formatPesos(total)}</p>
        </Card>
        {porMedio.map(([m, monto]) => (
          <Card key={m} className="p-4">
            <p className="text-sm text-zinc-500">{m}</p>
            <p className="text-xl font-semibold tracking-tight">{formatPesos(monto)}</p>
          </Card>
        ))}
      </div>
      <Card>
        <div className="flex justify-end border-b border-zinc-100 p-3">
          <Select
            className="w-48"
            aria-label="Medio de pago"
            value={medio}
            onValueChange={setMedio}
            options={[{ value: '', label: 'Todos los medios' }, ...porMedio.map(([m]) => ({ value: m, label: m }))]}
          />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th>Cliente</Th>
              <Th>Plan</Th>
              <Th>Medio</Th>
              <Th className="text-right">Monto</Th>
              <Th>Cubre hasta</Th>
            </tr>
          </thead>
          <tbody>
            {loading && <EmptyRow cols={6}>Cargando…</EmptyRow>}
            {error && <EmptyRow cols={6}>No se pudieron cargar los pagos.</EmptyRow>}
            {!loading && !error && pagos.length === 0 && <EmptyRow cols={6}>No hay pagos en este período.</EmptyRow>}
            {pagos.map((p) => (
              <tr key={p.id}>
                <Td className="tabular-nums">{formatFechaHora(p.fecha)}</Td>
                <Td>
                  <Link to={`/clientes/${p.clienteId}`} className="font-medium hover:underline">
                    {p.clienteNombre}
                  </Link>
                  {p.nota && <p className="max-w-56 truncate text-xs text-zinc-500">{p.nota}</p>}
                </Td>
                <Td>{p.planNombre}</Td>
                <Td>{p.medioPago}</Td>
                <Td className="text-right font-medium tabular-nums">
                  {p.proporcional && <Badge variant="info" className="mr-2">prop.</Badge>}
                  {formatPesos(p.monto)}
                </Td>
                <Td className="tabular-nums">{formatFecha(p.periodoHasta)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  )
}
