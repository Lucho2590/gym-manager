import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  Timestamp,
  where,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { nombreCompleto } from '@/lib/format'
import type { Cliente, Pago, Plan } from '@/types'
import { aDate } from './convert'
import { useLiveQuery } from './hooks'

const col = () => collection(db, 'pagos')

export const aPago = (id: string, d: DocumentData): Pago => ({
  id,
  clienteId: d.clienteId,
  clienteNombre: d.clienteNombre ?? '',
  planId: d.planId ?? '',
  planNombre: d.planNombre ?? '',
  monto: d.monto ?? 0,
  medioPago: d.medioPago ?? '',
  fecha: aDate(d.fecha) ?? new Date(),
  periodoDesde: aDate(d.periodoDesde) ?? new Date(),
  periodoHasta: aDate(d.periodoHasta) ?? new Date(),
  proporcional: d.proporcional ?? false,
  nota: d.nota ?? '',
  registradoPor: d.registradoPor ?? '',
})

export function usePagos(desde: Date, hasta: Date) {
  return useLiveQuery(
    () =>
      query(
        col(),
        where('fecha', '>=', Timestamp.fromDate(desde)),
        where('fecha', '<=', Timestamp.fromDate(hasta)),
        orderBy('fecha', 'desc'),
      ),
    (s) => aPago(s.id, s.data()),
    `pagos:${desde.getTime()}:${hasta.getTime()}`,
  )
}

export function usePagosCliente(clienteId: string | undefined) {
  return useLiveQuery(
    () => (clienteId ? query(col(), where('clienteId', '==', clienteId), orderBy('fecha', 'desc')) : null),
    (s) => aPago(s.id, s.data()),
    `pagos-cliente:${clienteId}`,
  )
}

export interface NuevoPago {
  monto: number
  medioPago: string
  fecha: Date
  periodoDesde: Date
  periodoHasta: Date
  proporcional: boolean
  nota: string
}

/**
 * Registra un pago y extiende el vencimiento del cliente en una sola transacción.
 * Si el cliente es titular de un plan familiar, el vencimiento se copia a todos los integrantes.
 */
export async function registrarPago(cliente: Cliente, plan: Plan | undefined, pago: NuevoPago, uid: string) {
  // Las queries no se pueden hacer dentro de una transacción: buscamos los integrantes antes.
  const integrantes = await getDocs(query(collection(db, 'clientes'), where('titularId', '==', cliente.id)))
  const pagoRef = doc(col())
  const hasta = Timestamp.fromDate(pago.periodoHasta)

  await runTransaction(db, async (tx) => {
    const clienteRef = doc(db, 'clientes', cliente.id)
    const snap = await tx.get(clienteRef)
    if (!snap.exists()) throw new Error('El cliente no existe')
    tx.set(pagoRef, {
      clienteId: cliente.id,
      clienteNombre: nombreCompleto(cliente),
      planId: plan?.id ?? cliente.planId,
      planNombre: plan?.nombre ?? cliente.planNombre,
      monto: pago.monto,
      medioPago: pago.medioPago,
      fecha: Timestamp.fromDate(pago.fecha),
      periodoDesde: Timestamp.fromDate(pago.periodoDesde),
      periodoHasta: hasta,
      proporcional: pago.proporcional,
      nota: pago.nota,
      registradoPor: uid,
      creadoEn: Timestamp.now(),
    })
    tx.update(clienteRef, { fechaVencimiento: hasta })
    for (const i of integrantes.docs) tx.update(i.ref, { fechaVencimiento: hasta })
  })
}
