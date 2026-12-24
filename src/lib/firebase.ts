import { initializeApp } from 'firebase/app'
import { getAuth, signInWithCustomToken } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

if (!firebaseConfig.projectId) {
  console.error('Falta la configuración de Firebase. Copiá .env.example a .env.local y completalo.')
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)

// Solo en desarrollo: permite que los tests de punta a punta entren con un token propio
// (no se puede automatizar el popup de Google). No existe en el build de producción.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __entrarConToken?: (t: string) => Promise<unknown> }).__entrarConToken = (t) =>
    signInWithCustomToken(auth, t)
}
