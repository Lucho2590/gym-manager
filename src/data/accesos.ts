import { addDoc, collection, getDocs, orderBy, query, Timestamp, where, type DocumentData, limit } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Acceso, MotivoAcceso } from '@/types'
import { aDate } from './convert'
import { useLiveQuery } from './hooks'

const col = () => collection(db, 'accesos')

export const aAcceso = (id: string, d: DocumentData): Acceso => ({
  id,
  sucursalId: d.sucursalId ?? '',
  sucursalNombre: d.sucursalNombre ?? '',
  dni: d.dni ?? '',
  clienteId: d.clienteId ?? null,
  clienteNombre: d.clienteNombre ?? null,
  fecha: aDate(d.fecha) ?? new Date(),
  resultado: d.resultado,
  motivo: d.motivo,
})

export function useAccesos(desde: Date, hasta: Date) {
  return useLiveQuery(
    () =>
      query(
        col(),
        where('fecha', '>=', Timestamp.fromDate(desde)),
        where('fecha', '<=', Timestamp.fromDate(hasta)),
        orderBy('fecha', 'desc'),
      ),
    (s) => aAcceso(s.id, s.data()),
    `accesos:${desde.getTime()}:${hasta.getTime()}`,
  )
}

export function useAccesosCliente(clienteId: string | undefined, max = 50) {
  return useLiveQuery(
    () => (clienteId ? query(col(), where('clienteId', '==', clienteId), orderBy('fecha', 'desc'), limit(max)) : null),
    (s) => aAcceso(s.id, s.data()),
    `accesos-cliente:${clienteId}:${max}`,
  )
}

/** Fechas de ingresos permitidos del cliente desde `desde` (para el límite semanal). */
export async function ingresosDesde(clienteId: string, desde: Date): Promise<Date[]> {
  const snap = await getDocs(
    query(col(), where('clienteId', '==', clienteId), where('fecha', '>=', Timestamp.fromDate(desde)), orderBy('fecha', 'desc')),
  )
  return snap.docs
    .map((d) => aAcceso(d.id, d.data()))
    .filter((a) => a.resultado === 'permitido')
    .map((a) => a.fecha)
}

export function registrarAcceso(a: {
  sucursalId: string
  sucursalNombre: string
  dni: string
  clienteId: string
  clienteNombre: string
  permitido: boolean
  motivo: MotivoAcceso
}) {
  return addDoc(col(), {
    sucursalId: a.sucursalId,
    sucursalNombre: a.sucursalNombre,
    dni: a.dni,
    clienteId: a.clienteId,
    clienteNombre: a.clienteNombre,
    fecha: Timestamp.now(),
    resultado: a.permitido ? 'permitido' : 'denegado',
    motivo: a.motivo,
  })
}
