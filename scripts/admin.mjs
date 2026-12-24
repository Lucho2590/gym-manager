// Gestión del staff desde la terminal (con la clave de servicio, saltea las reglas).
// Sirve para el primer dueño o para recuperar el acceso si nadie puede entrar.
//
//   pnpm admin:add <email> [rolId]   rolId: dueno (por defecto) | profe | recepcion | <id personalizado>
//   pnpm admin:remove <email>        desactiva el acceso
//   pnpm admin:list
//   pnpm admin:migrar                 pasa los usuarios de la colección vieja `admins` a `staff` (una sola vez)
//
// El usuario tiene que existir en Firebase Auth (haber entrado al menos una vez, o crearlo en la consola).
// Necesita la clave de servicio en secrets/ (nunca se commitea), o la ruta en GOOGLE_APPLICATION_CREDENTIALS.
import { readFileSync } from 'node:fs'
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const ruta = process.env.GOOGLE_APPLICATION_CREDENTIALS ?? 'secrets/fitnessmdp-firebase-adminsdk.json'
initializeApp({ credential: cert(JSON.parse(readFileSync(ruta, 'utf8'))) })
const auth = getAuth()
const db = getFirestore()

const ROLES_SISTEMA = [
  { id: 'dueno', nombre: 'Dueño', descripcion: 'Administra el gimnasio, el equipo y la caja.' },
  { id: 'profe', nombre: 'Profe', descripcion: 'Da clases y acompaña a los clientes.' },
  { id: 'recepcion', nombre: 'Recepción', descripcion: 'Atiende, da de alta clientes y cobra.' },
]

/** Crea los roles predefinidos si faltan (no pisa los que ya existen). */
async function asegurarRoles() {
  for (const r of ROLES_SISTEMA) {
    const ref = db.collection('roles').doc(r.id)
    if (!(await ref.get()).exists) {
      await ref.set({ nombre: r.nombre, descripcion: r.descripcion, sistema: true })
      console.log(`  rol creado: ${r.nombre}`)
    }
  }
}

/** Alta (o reactivación) en staff. Si no tiene datos, la app le pide completarlos al entrar. */
async function darAcceso(user, rolId) {
  if (!(await db.collection('roles').doc(rolId).get()).exists) throw new Error(`No existe el rol "${rolId}"`)
  const ref = db.collection('staff').doc(user.uid)
  const actual = await ref.get()
  if (actual.exists) {
    await ref.update({ rolId, activo: true })
  } else {
    const partes = (user.displayName ?? '').trim().split(/\s+/).filter(Boolean)
    await ref.set({
      email: (user.email ?? '').toLowerCase(),
      nombre: partes[0] ?? '',
      apellido: partes.slice(1).join(' '),
      fotoUrl: user.photoURL ?? '',
      dni: '',
      telefono: '',
      fechaNacimiento: null,
      rolId,
      activo: true,
      perfilCompleto: false,
      creadoEn: FieldValue.serverTimestamp(),
    })
  }
}

const [accion, email, rolId = 'dueno'] = process.argv.slice(2)
await asegurarRoles()

if (accion === 'list') {
  const roles = Object.fromEntries((await db.collection('roles').get()).docs.map((d) => [d.id, d.data().nombre]))
  for (const d of (await db.collection('staff').get()).docs) {
    const s = d.data()
    console.log(`${s.email}\t${roles[s.rolId] ?? s.rolId}\t${s.activo ? 'activo' : 'desactivado'}\t${s.perfilCompleto ? '' : '(falta completar datos)'}`)
  }
} else if (accion === 'migrar') {
  const viejos = await db.collection('admins').get()
  for (const d of viejos.docs) {
    const user = await auth.getUser(d.id).catch(() => null)
    if (!user) {
      console.log(`  ${d.id}: el usuario ya no existe en Auth, se omite`)
      continue
    }
    await darAcceso(user, 'dueno')
    await d.ref.delete()
    console.log(`  ✔ ${user.email} → staff (Dueño)`)
  }
  console.log(`Migrados: ${viejos.size}`)
} else if (accion === 'add' && email) {
  const user = await auth.getUserByEmail(email)
  await darAcceso(user, rolId)
  console.log(`✔ ${email} tiene acceso con el rol "${rolId}". UID: ${user.uid}`)
} else if (accion === 'remove' && email) {
  const user = await auth.getUserByEmail(email)
  await db.collection('staff').doc(user.uid).update({ activo: false })
  console.log(`✔ ${email} ya no tiene acceso.`)
} else {
  console.log('Uso: pnpm admin:add <email> [rolId] | pnpm admin:remove <email> | pnpm admin:list | pnpm admin:migrar')
  process.exit(1)
}
