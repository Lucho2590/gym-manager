import { isSameDay } from 'date-fns'
import { Info } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/auth/AuthProvider'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useCliente } from '@/data/clientes'
import { useConfig } from '@/data/config'
import { registrarPago } from '@/data/pagos'
import { usePlanes } from '@/data/planes'
import { aInputFecha, deInputFecha, formatFecha, formatPesos, nombreCompleto } from '@/lib/format'
import { calcularPago } from '@/lib/vencimientos'
import type { Cliente } from '@/types'

export function RegistrarPagoDialog({
  cliente: clienteOriginal,
  open,
  onOpenChange,
}: {
  cliente: Cliente | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  // Los integrantes de un plan familiar no pagan por separado: el pago va al titular.
  const titular = useCliente(clienteOriginal?.titularId ?? undefined)
  const cliente = clienteOriginal?.titularId ? titular.data : clienteOriginal
  const { data: planes } = usePlanes()
  const { data: config } = useConfig()
  const { user } = useAuth()
  const plan = planes.find((p) => p.id === cliente?.planId)

  const [fecha, setFecha] = useState(aInputFecha(new Date()))
  const [monto, setMonto] = useState('')
  const [hasta, setHasta] = useState('')
  const [medio, setMedio] = useState('')
  const [nota, setNota] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Dependencias primitivas: los objetos de Firestore cambian de identidad en cada snapshot
  // y no queremos pisar lo que el usuario editó a mano.
  const vencMs = cliente?.fechaVencimiento?.getTime() ?? null
  const planKey = plan ? `${plan.id}:${plan.precio}:${plan.reglaVencimiento}:${plan.prorrateo}:${plan.diaLimitePago}` : ''
  const calculo = useMemo(() => {
    if (!plan || !fecha) return null
    return calcularPago(plan, vencMs === null ? null : new Date(vencMs), deInputFecha(fecha), config.diasGracia)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey, vencMs, fecha, config.diasGracia, open])

  // Cada vez que cambia la sugerencia (cliente, plan o fecha) se recargan monto y vencimiento.
  useEffect(() => {
    if (!calculo) return
    setMonto(String(calculo.montoSugerido))
    setHasta(aInputFecha(calculo.periodoHasta))
  }, [calculo])

  useEffect(() => {
    if (open) {
      setFecha(aInputFecha(new Date()))
      setNota('')
      setMedio((m) => m || config.mediosPago[0] || '')
    }
  }, [open, config.mediosPago])

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (!cliente || !calculo || !user) return
    const montoNum = Number(monto)
    if (!(montoNum >= 0) || !hasta || !medio) return toast.error('Completá monto, vencimiento y medio de pago')
    const fechaPago = deInputFecha(fecha)
    const ahora = new Date()
    // Si el pago es de hoy guardamos la hora real; si es de otro día, mediodía.
    if (isSameDay(fechaPago, ahora)) fechaPago.setHours(ahora.getHours(), ahora.getMinutes(), ahora.getSeconds())
    else fechaPago.setHours(12)
    setGuardando(true)
    try {
      const montoEditado = montoNum !== calculo.montoSugerido
      await registrarPago(
        cliente,
        plan,
        {
          monto: montoNum,
          medioPago: medio,
          fecha: fechaPago,
          periodoDesde: calculo.periodoDesde,
          periodoHasta: deInputFecha(hasta),
          proporcional: calculo.proporcional || (montoEditado && montoNum < (plan?.precio ?? 0)),
          nota: nota.trim(),
        },
        user.uid,
      )
      toast.success(`Pago registrado. ${cliente.nombre} vence el ${formatFecha(deInputFecha(hasta))}`)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error('No se pudo registrar el pago')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar pago"
      description={
        cliente ? (
          <>
            {nombreCompleto(cliente)} · {cliente.planNombre || 'sin plan'} · vence {formatFecha(cliente.fechaVencimiento)}
          </>
        ) : undefined
      }
    >
      {clienteOriginal?.titularId && cliente && (
        <div className="mb-4 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800">
          {clienteOriginal.nombre} es integrante del grupo familiar de <b>{nombreCompleto(cliente)}</b>. El pago se registra al
          titular y extiende el vencimiento de todo el grupo.
        </div>
      )}
      {!plan && cliente && (
        <div className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          El cliente no tiene un plan válido asignado. Editalo y asignale un plan antes de registrar pagos.
        </div>
      )}
      <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-2">
        <Field label="Fecha del pago">
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
        </Field>
        <Field label="Medio de pago">
          <Select
            value={medio}
            onValueChange={setMedio}
            placeholder="Elegí el medio de pago"
            options={config.mediosPago.map((m) => ({ value: m, label: m }))}
          />
        </Field>
        <Field label="Monto" hint={plan ? `Precio del plan: ${formatPesos(plan.precio)}` : undefined}>
          <Input type="number" inputMode="numeric" min={0} value={monto} onChange={(e) => setMonto(e.target.value)} required />
        </Field>
        <Field label="Nuevo vencimiento">
          <Input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} required />
        </Field>
        {calculo && (
          <div className="flex gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600 sm:col-span-2">
            <Info className="mt-0.5 size-4 shrink-0 text-zinc-400" />
            <span>
              {calculo.detalle} Sugerido: <b>{formatPesos(calculo.montoSugerido)}</b> hasta el{' '}
              <b>{formatFecha(calculo.periodoHasta)}</b>.
            </span>
          </div>
        )}
        <Field label="Nota (opcional)" className="sm:col-span-2">
          <Textarea value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej: pagó con descuento por convenio" />
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando || !plan || !cliente}>
            {guardando ? 'Guardando…' : `Registrar ${monto ? formatPesos(Number(monto)) : ''}`}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
