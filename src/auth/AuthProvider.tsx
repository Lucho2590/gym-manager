import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { aMiembro } from '@/data/staff'
import { auth, db } from '@/lib/firebase'
import type { MiembroStaff } from '@/types'

/**
 * - sin_sesion: no entró.
 * - sin_acceso: entró con una cuenta que no es del staff (no fue invitada o todavía no aceptó).
 * - inactivo: es del staff pero lo desactivaron.
 * - perfil_incompleto: le falta cargar DNI, teléfono o fecha de nacimiento.
 * - ok: puede usar la app.
 */
export type EstadoAcceso = 'cargando' | 'sin_sesion' | 'sin_acceso' | 'inactivo' | 'perfil_incompleto' | 'ok'

interface AuthState {
  user: User | null
  miembro: MiembroStaff | null
  estado: EstadoAcceso
  entrarConGoogle: () => Promise<void>
  salir: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export async function entrarConGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await signInWithPopup(auth, provider)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authListo, setAuthListo] = useState(false)
  const [miembro, setMiembro] = useState<{ uid: string; data: MiembroStaff | null } | null>(null)

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u)
        setAuthListo(true)
      }),
    [],
  )

  // El documento staff/{uid} se escucha en vivo: si le cambian el rol o lo desactivan, se entera al instante.
  useEffect(() => {
    if (!user) return setMiembro(null)
    return onSnapshot(
      doc(db, 'staff', user.uid),
      (snap) => setMiembro({ uid: user.uid, data: snap.exists() ? aMiembro(snap.id, snap.data()) : null }),
      () => setMiembro({ uid: user.uid, data: null }),
    )
  }, [user])

  let estado: EstadoAcceso
  const datos = miembro && miembro.uid === user?.uid ? miembro.data : null
  if (!authListo) estado = 'cargando'
  else if (!user) estado = 'sin_sesion'
  else if (!miembro || miembro.uid !== user.uid) estado = 'cargando'
  else if (!datos) estado = 'sin_acceso'
  else if (!datos.activo) estado = 'inactivo'
  else if (!datos.perfilCompleto) estado = 'perfil_incompleto'
  else estado = 'ok'

  return (
    <AuthContext.Provider value={{ user, miembro: datos, estado, entrarConGoogle, salir: () => signOut(auth) }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fuera de AuthProvider')
  return ctx
}

/** "Leandro Hernán Mansilla" → { nombre: "Leandro", apellido: "Hernán Mansilla" } (editable después). */
export function separarNombre(displayName: string | null | undefined) {
  const partes = (displayName ?? '').trim().split(/\s+/).filter(Boolean)
  return { nombre: partes[0] ?? '', apellido: partes.slice(1).join(' ') }
}
