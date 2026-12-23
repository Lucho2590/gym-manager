import { doc, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { CONFIG_DEFAULT, type ConfigGeneral } from '@/types'
import { useLiveDoc } from './hooks'

const ref = () => doc(db, 'config', 'general')

export function useConfig() {
  const live = useLiveDoc(ref, (_id, d) => ({ ...CONFIG_DEFAULT, ...d }) as ConfigGeneral, 'config')
  return { ...live, data: live.data ?? CONFIG_DEFAULT }
}

export function guardarConfig(config: ConfigGeneral) {
  return setDoc(ref(), config)
}
