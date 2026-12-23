import { soloDigitos } from './format'

/**
 * Arma un link wa.me. Si el número no trae código de país, asume Argentina (+54 9).
 * Acepta formatos tipo "223 555-1234", "0223 15 555 1234", "+54 9 223 5551234".
 */
export function linkWhatsapp(telefono: string, mensaje: string): string | null {
  let n = soloDigitos(telefono)
  if (!n) return null
  if (n.startsWith('00')) n = n.slice(2)
  if (!n.startsWith('54')) {
    if (n.startsWith('0')) n = n.slice(1)
    // "15" después del código de área (formato viejo de celulares)
    n = n.replace(/^(\d{2,4})15(\d{6,8})$/, '$1$2')
    n = `549${n}`
  } else if (!n.startsWith('549')) {
    n = `549${n.slice(2)}`
  }
  return `https://wa.me/${n}?text=${encodeURIComponent(mensaje)}`
}
