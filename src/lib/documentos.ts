import { AsYouType, parsePhoneNumberFromString } from 'libphonenumber-js/min'
import { soloDigitos } from './format'

export const DNI_MAX_DIGITOS = 8

/** "12345678" → "12.345.678" (también sirve mientras se escribe: "1234" → "1.234"). */
export function formatDni(dni: string): string {
  const d = soloDigitos(dni).slice(0, DNI_MAX_DIGITOS)
  return d.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export const dniValido = (dni: string) => /^\d{6,8}$/.test(soloDigitos(dni))

/**
 * Teléfono argentino a su forma guardada: código de área + número, sin 0, sin 15 y sin +54 9.
 * "0223 15 123-4567", "+54 9 223 1234567" y "2231234567" → "2231234567".
 * Si no se reconoce como número argentino válido, devuelve los dígitos tal cual.
 */
export function normalizarTelefono(tel: string): string {
  const n = parsePhoneNumberFromString(tel, 'AR')
  if (!n?.isValid() || n.country !== 'AR') return soloDigitos(tel)
  const nacional = String(n.nationalNumber)
  // En Argentina los celulares se guardan internamente con un 9 adelante (+54 9 …): se lo sacamos.
  return nacional.length === 11 && nacional.startsWith('9') ? nacional.slice(1) : nacional
}

export const telefonoValido = (tel: string) => {
  const n = parsePhoneNumberFromString(tel, 'AR')
  return !!n?.isValid() && n.country === 'AR'
}

/**
 * Formato para mostrar y para el input mientras se escribe: "223 123-4567", "11 4567-8901", "2254 12-3456".
 * Respeta lo que el usuario está escribiendo (si arranca con 0 o +54 también lo formatea).
 */
export function formatTelefono(tel: string): string {
  const limpio = tel.trim().startsWith('+') ? '+' + soloDigitos(tel) : soloDigitos(tel)
  if (!limpio) return ''
  return new AsYouType('AR').input(limpio)
}

/** Para mostrar un teléfono guardado (siempre en su forma normalizada y linda). */
export const mostrarTelefono = (tel: string) => (tel ? formatTelefono(normalizarTelefono(tel)) : '')
