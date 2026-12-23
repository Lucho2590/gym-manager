import {
  collection,
  doc,
  getDoc,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Cliente } from '@/types'
import { aDate, aTimestamp } from './convert'
import { useLiveDoc, useLiveQuery } from './hooks'

const col = () => collection(db, 'clientes')

export const aCliente = (id: string, d: DocumentData): Cliente => ({
  id,
  nombre: d.nombre ?? '',
  apellido: d.apellido ?? '',
  dni: d.dni ?? '',
  telefono: d.telefono ?? '',
  email: d.email ?? '',
  fechaNacimiento: aDate(d.fechaNacimiento),
  planId: d.planId ?? '',
  planNombre: d.planNombre ?? '',
  sucursalIds: Array.isArray(d.sucursalIds) ? d.sucursalIds : [],
  titularId: d.titularId ?? null,
  fechaAlta: aDate(d.fechaAlta) ?? new Date(),
  fechaVencimiento: aDate(d.fechaVencimiento),
  activo: d.activo ?? true,
  notas: d.notas ?? '',
})

export function useClientes() {
  return useLiveQuery(() => query(col(), orderBy('apellido'), orderBy('nombre')), (s) => aCliente(s.id, s.data()), 'clientes')
}

export function useCliente(id: string | undefined) {
  return useLiveDoc(() => (id ? doc(db, 'clientes', id) : null), aCliente, `cliente:${id}`)
}

/** Integrantes de un grupo familiar (sin el titular). */
export function useIntegrantes(titularId: string | undefined) {
  return useLiveQuery(
    () => (titularId ? query(col(), where('titularId', '==', titularId)) : null),
    (s) => aCliente(s.id, s.data()),
    `integrantes:${titularId}`,
  )
}

export type ClienteInput = Pick<
  Cliente,
  'nombre' | 'apellido' | 'dni' | 'telefono' | 'email' | 'fechaNacimiento' | 'planId' | 'planNombre' | 'sucursalIds' | 'titularId' | 'notas'
>

export class DniDuplicadoError extends Error {
  dni: string
  constructor(dni: string) {
    super(`Ya existe un cliente con DNI ${dni}`)
    this.dni = dni
  }
}

/**
 * Crea un cliente. El índice `dnis/{dni}` garantiza que no haya dos clientes con el mismo DNI
 * y permite que el molino lo encuentre leyendo un solo documento.
 * Si es integrante de un grupo familiar, hereda el vencimiento del titular.
 */
export async function crearCliente(input: ClienteInput): Promise<string> {
  const ref = doc(col())
  await runTransaction(db, async (tx) => {
    const dniRef = doc(db, 'dnis', input.dni)
    if ((await tx.get(dniRef)).exists()) throw new DniDuplicadoError(input.dni)
    let fechaVencimiento = null
    if (input.titularId) {
      const titular = await tx.get(doc(db, 'clientes', input.titularId))
      fechaVencimiento = titular.data()?.fechaVencimiento ?? null
    }
    tx.set(ref, {
      ...input,
      titularId: input.titularId || null,
      fechaAlta: serverTimestamp(),
      fechaVencimiento,
      activo: true,
    })
    tx.set(dniRef, { clienteId: ref.id })
  })
  return ref.id
}

export async function actualizarCliente(cliente: Cliente, input: ClienteInput) {
  await runTransaction(db, async (tx) => {
    const cambiaDni = input.dni !== cliente.dni
    const nuevoDniRef = doc(db, 'dnis', input.dni)
    if (cambiaDni && (await tx.get(nuevoDniRef)).exists()) throw new DniDuplicadoError(input.dni)
    tx.update(doc(db, 'clientes', cliente.id), { ...input, titularId: input.titularId || null })
    if (cambiaDni) {
      tx.delete(doc(db, 'dnis', cliente.dni))
      tx.set(nuevoDniRef, { clienteId: cliente.id })
    }
  })
}

export function setClienteActivo(id: string, activo: boolean) {
  return updateDoc(doc(db, 'clientes', id), { activo })
}

/** Corrige a mano el vencimiento (ej. congelar la cuota por lesión). */
export function setVencimiento(id: string, fecha: Date | null) {
  return updateDoc(doc(db, 'clientes', id), { fechaVencimiento: aTimestamp(fecha) })
}

/** Lectura puntual para el molino: dnis/{dni} → clientes/{id}. */
export async function buscarPorDni(dni: string): Promise<Cliente | null> {
  const idx = await getDoc(doc(db, 'dnis', dni))
  const clienteId = idx.data()?.clienteId as string | undefined
  if (!clienteId) return null
  const snap = await getDoc(doc(db, 'clientes', clienteId))
  return snap.exists() ? aCliente(snap.id, snap.data()) : null
}
