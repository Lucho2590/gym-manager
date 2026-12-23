import { addDoc, collection, doc, orderBy, query, updateDoc, type DocumentData } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Sucursal } from '@/types'
import { useLiveDoc, useLiveQuery } from './hooks'

const col = () => collection(db, 'sucursales')

export const aSucursal = (id: string, d: DocumentData): Sucursal => ({
  id,
  nombre: d.nombre ?? '',
  direccion: d.direccion ?? '',
  mapsUrl: d.mapsUrl ?? '',
  activo: d.activo ?? true,
})

export function useSucursales() {
  return useLiveQuery(() => query(col(), orderBy('nombre')), (s) => aSucursal(s.id, s.data()), 'sucursales')
}

export function useSucursal(id: string | undefined) {
  return useLiveDoc(() => (id ? doc(db, 'sucursales', id) : null), aSucursal, `sucursal:${id}`)
}

export type SucursalInput = Omit<Sucursal, 'id'>

export function crearSucursal(s: SucursalInput) {
  return addDoc(col(), s)
}

export function actualizarSucursal(id: string, s: Partial<SucursalInput>) {
  return updateDoc(doc(db, 'sucursales', id), s)
}

/** Acepta links de Google Maps: google.com/maps, maps.google.com, maps.app.goo.gl, goo.gl/maps, g.co. */
export function esLinkGoogleMaps(valor: string): boolean {
  let url: URL
  try {
    url = new URL(valor.trim())
  } catch {
    return false
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
  const host = url.hostname.toLowerCase()
  return (
    /(^|\.)google\.[a-z.]+$/.test(host) ||
    host === 'maps.app.goo.gl' ||
    host === 'goo.gl' ||
    host === 'g.co'
  )
}

/** URL del kiosco (molino) de una sucursal. Es la que se abre en la PC de cada molino. */
export const urlKiosco = (id: string) => `/acceso/${id}`
