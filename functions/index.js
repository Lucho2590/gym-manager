// Envía por mail las invitaciones al staff.
//
// Escucha invitaciones/{token}: cuando hay una pendiente con mail.estado == 'pendiente'
// (recién creada o "Reenviar"), manda el mail por SMTP y deja el resultado en `mail`.
//
// Requiere el plan Blaze y dos secretos:
//   firebase functions:secrets:set SMTP_USER   (ej. tucuenta@gmail.com)
//   firebase functions:secrets:set SMTP_PASS   (con Gmail: una "contraseña de aplicación")
// Opcional: SMTP_HOST / SMTP_PORT como variables (por defecto Gmail, 465).
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { defineSecret, defineString } from 'firebase-functions/params'
import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import nodemailer from 'nodemailer'

initializeApp()

const SMTP_USER = defineSecret('SMTP_USER')
const SMTP_PASS = defineSecret('SMTP_PASS')
const SMTP_HOST = defineString('SMTP_HOST', { default: 'smtp.gmail.com' })
const SMTP_PORT = defineString('SMTP_PORT', { default: '465' })

const escapar = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function armarMail(inv) {
  const gimnasio = inv.nombreGimnasio || 'el gimnasio'
  const vence = inv.expiraEn?.toDate?.().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' })
  const asunto = `Te invitaron al equipo de ${gimnasio}`
  const texto = [
    `Hola,`,
    ``,
    `${inv.creadaPorNombre || 'El equipo'} te invitó a sumarte al equipo de ${gimnasio} con el rol ${inv.rolNombre}.`,
    `Para aceptar, entrá a este link con tu cuenta de Google (${inv.email}):`,
    inv.link,
    vence ? `\nLa invitación vence el ${vence}.` : '',
  ].join('\n')
  const html = `
  <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a">
    <h2 style="margin:0 0 12px">Te invitaron al equipo de ${escapar(gimnasio)}</h2>
    <p style="margin:0 0 12px;line-height:1.5">${escapar(inv.creadaPorNombre || 'El equipo')} te invitó a sumarte con el rol <b>${escapar(inv.rolNombre)}</b>.</p>
    <p style="margin:0 0 20px;line-height:1.5">Entrá con tu cuenta de Google <b>${escapar(inv.email)}</b> para aceptar.</p>
    <a href="${escapar(inv.link)}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">Aceptar invitación</a>
    ${vence ? `<p style="margin:20px 0 0;color:#64748b;font-size:13px">La invitación vence el ${escapar(vence)}.</p>` : ''}
    <p style="margin:12px 0 0;color:#64748b;font-size:13px">Si no esperabas este mail, ignoralo.</p>
  </div>`
  return { asunto, texto, html }
}

export const enviarInvitacion = onDocumentWritten(
  { document: 'invitaciones/{id}', region: 'us-central1', secrets: [SMTP_USER, SMTP_PASS] },
  async (event) => {
    const despues = event.data?.after
    if (!despues?.exists) return
    const inv = despues.data()
    if (inv.estado !== 'pendiente' || inv.mail?.estado !== 'pendiente') return

    const ref = despues.ref
    // Marca "enviando" en una transacción para no mandarlo dos veces si el evento se repite.
    const tomado = await getFirestore().runTransaction(async (tx) => {
      const actual = await tx.get(ref)
      if (actual.data()?.mail?.estado !== 'pendiente') return false
      tx.update(ref, { 'mail.estado': 'enviando' })
      return true
    })
    if (!tomado) return

    try {
      const transporte = nodemailer.createTransport({
        host: SMTP_HOST.value(),
        port: Number(SMTP_PORT.value()),
        secure: Number(SMTP_PORT.value()) === 465,
        auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() },
      })
      const { asunto, texto, html } = armarMail(inv)
      await transporte.sendMail({
        from: { name: inv.nombreGimnasio || 'Gym Manager', address: SMTP_USER.value() },
        to: inv.email,
        subject: asunto,
        text: texto,
        html,
      })
      await ref.update({ mail: { estado: 'enviado', enviadoEn: FieldValue.serverTimestamp() } })
    } catch (e) {
      console.error('No se pudo enviar la invitación', event.params.id, e)
      await ref.update({ mail: { estado: 'error', error: String(e?.message ?? e).slice(0, 300) } })
    }
  },
)
