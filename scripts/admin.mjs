// Da (o quita) acceso al sistema a un usuario ya registrado en Firebase Auth.
// Uso:
//   pnpm admin:add <email> [rol]     rol por defecto: "superuser"
//   pnpm admin:remove <email>
//   pnpm admin:list
// Necesita la clave de servicio en secrets/ (nunca se commitea), o la ruta en
// GOOGLE_APPLICATION_CREDENTIALS.
import { readFileSync } from 'node:fs'
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const ruta = process.env.GOOGLE_APPLICATION_CREDENTIALS ?? 'secrets/fitnessmdp-firebase-adminsdk.json'
initializeApp({ credential: cert(JSON.parse(readFileSync(ruta, 'utf8'))) })
const auth = getAuth()
const db = getFirestore()

const [accion, email, rol = 'superuser'] = process.argv.slice(2)

if (accion === 'list') {
  const snap = await db.collection('admins').get()
  for (const d of snap.docs) {
    const u = await auth.getUser(d.id).catch(() => null)
    console.log(`${u?.email ?? '(usuario borrado)'}\t${d.data().rol ?? '-'}\t${d.id}`)
  }
} else if ((accion === 'add' || accion === 'remove') && email) {
  const user = await auth.getUserByEmail(email)
  const ref = db.collection('admins').doc(user.uid)
  if (accion === 'add') {
    await ref.set({ email, rol, nombre: user.displayName ?? email, creadoEn: FieldValue.serverTimestamp() }, { merge: true })
    console.log(`✔ ${email} ahora es admin (${rol}). UID: ${user.uid}`)
  } else {
    await ref.delete()
    console.log(`✔ ${email} ya no tiene acceso.`)
  }
} else {
  console.log('Uso: pnpm admin:add <email> [rol] | pnpm admin:remove <email> | pnpm admin:list')
  process.exit(1)
}
