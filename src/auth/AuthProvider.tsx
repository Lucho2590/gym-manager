import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { auth, db } from '@/lib/firebase'

interface AuthState {
  user: User | null
  /** true si existe admins/{uid}. Las reglas de Firestore exigen lo mismo. */
  esAdmin: boolean
  loading: boolean
  salir: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, 'salir'>>({ user: null, esAdmin: false, loading: true })

  useEffect(
    () =>
      onAuthStateChanged(auth, async (user) => {
        if (!user) return setState({ user: null, esAdmin: false, loading: false })
        setState((s) => ({ ...s, loading: true }))
        let esAdmin = false
        try {
          esAdmin = (await getDoc(doc(db, 'admins', user.uid))).exists()
        } catch {
          esAdmin = false
        }
        setState({ user, esAdmin, loading: false })
      }),
    [],
  )

  return <AuthContext.Provider value={{ ...state, salir: () => signOut(auth) }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fuera de AuthProvider')
  return ctx
}
