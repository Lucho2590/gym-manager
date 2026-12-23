import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { EstadoInvitacion, Invitacion, MiembroStaff, Rol } from '@/types'
import { aDate } from './convert'
import { useLiveQuery } from './hooks'

// ---------- Roles ----------

export const aRol = (id: string, d: DocumentData): Rol => ({
  id,
  nombre: d.nombre ?? '',
  descripcion: d.descripcion ?? '',
  sistema: d.sistema ?? false,
})

export function useRoles() {
  return useLiveQuery(() => query(collection(db, 'roles'), orderBy('nombre')), (s) => aRol(s.id, s.data()), 'roles')
}

export const ROLES_INICIALES: Rol[] = [
  { id: 'dueno', nombre: 'Dueño', descripcion: 'Administra el gimnasio, el equipo y la caja.', sistema: true },
  { id: 'profe', nombre: 'Profe', descripcion: 'Da clases y acompaña a los clientes.', sistema: true },
  { id: 'recepcion', nombre: 'Recepción', descripcion: 'Atiende, da de alta clientes y cobra.', sistema: true },
]

export function crearRol(r: { nombre: string; descripcion: string }) {
  return setDoc(doc(collection(db, 'roles')), { ...r, sistema: false })
}

export function actualizarRol(id: string, r: { nombre: string; descripcion: string }) {
  return updateDoc(doc(db, 'roles', id), r)
}

export function borrarRol(id: string) {
  return deleteDoc(doc(db, 'roles', id))
}

// ---------- Miembros ----------

export const aMiembro = (id: string, d: DocumentData): MiembroStaff => ({
  id,
  email: d.email ?? '',
  nombre: d.nombre ?? '',
  apellido: d.apellido ?? '',
  fotoUrl: d.fotoUrl ?? '',
  dni: d.dni ?? '',
  telefono: d.telefono ?? '',
  fechaNacimiento: aDate(d.fechaNacimiento),
  rolId: d.rolId ?? '',
  activo: d.activo ?? false,
  perfilCompleto: d.perfilCompleto ?? false,
  creadoEn: aDate(d.creadoEn),
})

export function useStaff() {
  return useLiveQuery(() => query(collection(db, 'staff'), orderBy('nombre')), (s) => aMiembro(s.id, s.data()), 'staff')
}

export function setRolMiembro(uid: string, rolId: string) {
  return updateDoc(doc(db, 'staff', uid), { rolId })
}

export function setMiembroActivo(uid: string, activo: boolean) {
  return updateDoc(doc(db, 'staff', uid), { activo })
}

export interface DatosPerfil {
  nombre: string
  apellido: string
  dni: string
  telefono: string
  fechaNacimiento: Date
}

/** El propio miembro completa o corrige sus datos. */
export function guardarMiPerfil(uid: string, datos: DatosPerfil & { fotoUrl?: string }) {
  return updateDoc(doc(db, 'staff', uid), { ...datos, perfilCompleto: true })
}

// ---------- Invitaciones ----------

export const DIAS_VALIDEZ_INVITACION = 7

export const aInvitacion = (id: string, d: DocumentData): Invitacion => ({
  id,
  email: d.email ?? '',
  rolId: d.rolId ?? '',
  rolNombre: d.rolNombre ?? '',
  nombreGimnasio: d.nombreGimnasio ?? '',
  link: d.link ?? '',
  estado: d.estado ?? 'pendiente',
  creadaPor: d.creadaPor ?? '',
  creadaPorNombre: d.creadaPorNombre ?? '',
  creadaEn: aDate(d.creadaEn),
  expiraEn: aDate(d.expiraEn) ?? new Date(0),
  aceptadaPor: d.aceptadaPor ?? null,
  mail: { estado: d.mail?.estado ?? 'pendiente', error: d.mail?.error, enviadoEn: aDate(d.mail?.enviadoEn) },
})

export function useInvitacionesPendientes() {
  return useLiveQuery(
    () => query(collection(db, 'invitaciones'), where('estado', '==', 'pendiente'), orderBy('creadaEn', 'desc')),
    (s) => aInvitacion(s.id, s.data()),
    'invitaciones-pendientes',
  )
}

/** Token largo y aleatorio: el id del documento es el secreto del link. */
function nuevoToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Dirección pública de la app para armar el link (en desarrollo, la de la PC). */
const baseUrl = () => (import.meta.env.VITE_APP_URL as string | undefined)?.replace(/\/$/, '') || window.location.origin

export const normalizarEmail = (e: string) => e.trim().toLowerCase()

export async function crearInvitacion(datos: {
  email: string
  rol: Rol
  nombreGimnasio: string
  creadaPor: { uid: string; nombre: string }
}): Promise<Invitacion> {
  const id = nuevoToken()
  const link = `${baseUrl()}/invitacion/${id}`
  const expiraEn = new Date(Date.now() + DIAS_VALIDEZ_INVITACION * 24 * 60 * 60 * 1000)
  const data = {
    email: normalizarEmail(datos.email),
    rolId: datos.rol.id,
    rolNombre: datos.rol.nombre,
    nombreGimnasio: datos.nombreGimnasio,
    link,
    estado: 'pendiente' as EstadoInvitacion,
    creadaPor: datos.creadaPor.uid,
    creadaPorNombre: datos.creadaPor.nombre,
    creadaEn: serverTimestamp(),
    expiraEn: Timestamp.fromDate(expiraEn),
    aceptadaPor: null,
    // La Cloud Function `enviarInvitacion` ve "pendiente", manda el mail y lo pasa a "enviado".
    mail: { estado: 'pendiente' },
  }
  await setDoc(doc(db, 'invitaciones', id), data)
  return aInvitacion(id, { ...data, creadaEn: new Date(), expiraEn: Timestamp.fromDate(expiraEn) })
}

export function cancelarInvitacion(id: string) {
  return updateDoc(doc(db, 'invitaciones', id), { estado: 'cancelada' })
}

/** Vuelve a pedir el envío del mail (la Cloud Function reacciona al cambio). */
export function reenviarInvitacion(id: string) {
  return updateDoc(doc(db, 'invitaciones', id), { mail: { estado: 'pendiente' } })
}

export type ResultadoLectura =
  | { tipo: 'ok'; invitacion: Invitacion }
  | { tipo: 'no_es_para_vos' }
  | { tipo: 'cancelada' | 'aceptada' | 'vencida'; invitacion: Invitacion }

/**
 * Lee la invitación como el invitado. Las reglas solo dejan leerla si el email de la cuenta
 * de Google coincide con el invitado, así que "permiso denegado" = es para otra cuenta (o no existe).
 */
export async function leerInvitacion(id: string): Promise<ResultadoLectura> {
  let snap
  try {
    snap = await getDoc(doc(db, 'invitaciones', id))
  } catch {
    return { tipo: 'no_es_para_vos' }
  }
  if (!snap.exists()) return { tipo: 'no_es_para_vos' }
  const invitacion = aInvitacion(snap.id, snap.data())
  if (invitacion.estado !== 'pendiente') return { tipo: invitacion.estado, invitacion }
  if (invitacion.expiraEn < new Date()) return { tipo: 'vencida', invitacion }
  return { tipo: 'ok', invitacion }
}

/**
 * Acepta la invitación: crea staff/{uid} y marca la invitación como aceptada, todo junto.
 * Las reglas verifican que la invitación esté pendiente, sin vencer y que sea para este email.
 */
export async function aceptarInvitacion(
  invitacion: Invitacion,
  usuario: { uid: string; email: string; fotoUrl: string },
  perfil: DatosPerfil,
) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'staff', usuario.uid), {
    email: normalizarEmail(usuario.email),
    fotoUrl: usuario.fotoUrl,
    ...perfil,
    rolId: invitacion.rolId,
    activo: true,
    perfilCompleto: true,
    invitacionId: invitacion.id,
    creadoEn: serverTimestamp(),
  })
  batch.update(doc(db, 'invitaciones', invitacion.id), { estado: 'aceptada', aceptadaPor: usuario.uid })
  await batch.commit()
}
