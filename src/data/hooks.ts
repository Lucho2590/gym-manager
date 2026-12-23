import { useEffect, useState } from 'react'
import {
  onSnapshot,
  type DocumentData,
  type DocumentReference,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'

export interface Live<T> {
  data: T
  loading: boolean
  error: Error | null
}

/**
 * Suscripción en vivo a una query. `key` debe cambiar cuando cambian los parámetros de la query
 * (la query en sí se recrea en cada render, así que no sirve como dependencia).
 */
export function useLiveQuery<T>(
  build: () => Query<DocumentData> | null,
  map: (d: QueryDocumentSnapshot<DocumentData>) => T,
  key: string,
): Live<T[]> {
  const [state, setState] = useState<Live<T[]>>({ data: [], loading: true, error: null })
  useEffect(() => {
    const q = build()
    if (!q) {
      setState({ data: [], loading: false, error: null })
      return
    }
    setState((s) => ({ ...s, loading: true }))
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map(map), loading: false, error: null }),
      (error) => {
        console.error(error)
        setState({ data: [], loading: false, error })
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}

export function useLiveDoc<T>(
  build: () => DocumentReference<DocumentData> | null,
  map: (id: string, data: DocumentData) => T,
  key: string,
): Live<T | null> {
  const [state, setState] = useState<Live<T | null>>({ data: null, loading: true, error: null })
  useEffect(() => {
    const ref = build()
    if (!ref) {
      setState({ data: null, loading: false, error: null })
      return
    }
    setState((s) => ({ ...s, loading: true }))
    return onSnapshot(
      ref,
      (snap) => setState({ data: snap.exists() ? map(snap.id, snap.data()) : null, loading: false, error: null }),
      (error) => {
        console.error(error)
        setState({ data: null, loading: false, error })
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}
