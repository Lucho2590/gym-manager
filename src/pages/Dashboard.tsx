import { differenceInCalendarDays, endOfDay, startOfDay, startOfMonth } from 'date-fns'
import { AlertTriangle, CalendarClock, DoorOpen, UserCheck, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { BotonWhatsapp } from '@/components/AccionesCliente'
import { PageHeader } from '@/components/layout/AppLayout'
import { RegistrarPagoDialog } from '@/components/RegistrarPagoDialog'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { useAccesos } from '@/data/accesos'
import { useClientesConEstado, type ClienteConEstado } from '@/data/estado'
import { usePagos } from '@/data/pagos'
import { formatFecha, formatMes, formatPesos, nombreCompleto } from '@/lib/format'
import type { Cliente } from '@/types'

function Stat({ label, value, icon: Icon, tone }: { label: string; value: string | number; icon: typeof Wallet; tone: string }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className={`flex size-11 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-sm text-zinc-500">{label}</p>
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
      </div>
    </Card>
  )
}

function ListaClientes({
  titulo,
  descripcion,
  clientes,
  vacio,
  gimnasio,
  onPagar,
}: {
  titulo: string
  descripcion: string
  clientes: ClienteConEstado[]
  vacio: string
  gimnasio: string
  onPagar: (c: Cliente) => void
}) {
  const hoy = new Date()
  return (
    <Card>
      <CardHeader title={`${titulo} (${clientes.length})`} description={descripcion} />
      <ul className="divide-y divide-zinc-100">
        {clientes.length === 0 && <li className="px-5 py-8 text-center text-sm text-zinc-500">{vacio}</li>}
        {clientes.map((c) => {
          const dias = c.fechaVencimiento ? differenceInCalendarDays(c.fechaVencimiento, hoy) : 0
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/clientes/${c.id}`} className="font-medium hover:underline">
                  {nombreCompleto(c)}
                </Link>
                <p className="text-xs text-zinc-500">
                  {c.planNombre} · {dias < 0 ? `venció el ${formatFecha(c.fechaVencimiento)} (hace ${-dias} d)` : dias === 0 ? 'vence hoy' : `vence el ${formatFecha(c.fechaVencimiento)} (en ${dias} d)`}
                </p>
              </div>
              <BotonWhatsapp cliente={c} estado={c.estado} gimnasio={gimnasio} />
              <Button size="sm" variant="outline" onClick={() => onPagar(c)}>
                Registrar pago
              </Button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function Dashboard() {
  const { data: clientes, config, loading } = useClientesConEstado()
  const [pagando, setPagando] = useState<Cliente | null>(null)

  const [rango] = useState(() => ({ mes: startOfMonth(new Date()), hoy: startOfDay(new Date()), fin: endOfDay(new Date()) }))
  const pagosMes = usePagos(rango.mes, rango.fin)
  const accesosHoy = useAccesos(rango.hoy, rango.fin)

  const activos = clientes.filter((c) => c.activo)
  const orden = (a: Cliente, b: Cliente) => (a.fechaVencimiento?.getTime() ?? 0) - (b.fechaVencimiento?.getTime() ?? 0)
  // Los integrantes de un grupo familiar se gestionan desde el titular.
  const titulares = activos.filter((c) => !c.titularId)
  const vencidos = titulares.filter((c) => c.estado === 'vencida').sort(orden).reverse()
  const porVencer = titulares.filter((c) => c.estado === 'por_vencer').sort(orden)

  const { cobradoHoy, cobradoMes } = useMemo(() => {
    let hoy = 0
    let mes = 0
    for (const p of pagosMes.data) {
      mes += p.monto
      if (p.fecha >= rango.hoy) hoy += p.monto
    }
    return { cobradoHoy: hoy, cobradoMes: mes }
  }, [pagosMes.data, rango.hoy])

  const ingresosHoy = accesosHoy.data.filter((a) => a.resultado === 'permitido').length

  return (
    <>
      <PageHeader title="Inicio" description={`Resumen de ${formatMes(new Date())}`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Clientes activos" value={loading ? '…' : activos.length} icon={UserCheck} tone="bg-brand-100 text-brand-700" />
        <Stat label="Cuotas vencidas" value={loading ? '…' : vencidos.length} icon={AlertTriangle} tone="bg-red-100 text-red-700" />
        <Stat label="Ingresos hoy" value={ingresosHoy} icon={DoorOpen} tone="bg-sky-100 text-sky-700" />
        <Stat label="Cobrado en el mes" value={formatPesos(cobradoMes)} icon={Wallet} tone="bg-amber-100 text-amber-700" />
      </div>
      <p className="mt-2 text-right text-xs text-zinc-500">Cobrado hoy: {formatPesos(cobradoHoy)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ListaClientes
          titulo="Cuotas vencidas"
          descripcion="No pueden pasar por el molino hasta que paguen."
          clientes={vencidos}
          vacio="No hay cuotas vencidas 🎉"
          gimnasio={config.nombreGimnasio}
          onPagar={setPagando}
        />
        <ListaClientes
          titulo="Por vencer"
          descripcion={`Vencen en los próximos ${config.avisoDiasAntes} días.`}
          clientes={porVencer}
          vacio="Nadie vence en los próximos días."
          gimnasio={config.nombreGimnasio}
          onPagar={setPagando}
        />
      </div>

      <div className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
        <CalendarClock className="size-4" />
        Los avisos usan {config.avisoDiasAntes} días de anticipación
        {config.diasGracia > 0 ? ` y ${config.diasGracia} días de gracia` : ''}. Se cambia en{' '}
        <Link to="/configuracion" className="underline">
          Configuración
        </Link>
        .
      </div>

      <RegistrarPagoDialog cliente={pagando} open={!!pagando} onOpenChange={(o) => !o && setPagando(null)} />
    </>
  )
}
