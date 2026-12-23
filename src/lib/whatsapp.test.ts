import { describe, expect, it } from 'vitest'
import { linkWhatsapp } from './whatsapp'

describe('linkWhatsapp', () => {
  const num = (t: string) => linkWhatsapp(t, 'hola')?.split('?')[0]
  it('agrega +54 9', () => expect(num('223 555-1234')).toBe('https://wa.me/5492235551234'))
  it('saca el 0 y el 15', () => expect(num('0223 15 555 1234')).toBe('https://wa.me/5492235551234'))
  it('respeta el formato internacional', () => expect(num('+54 9 223 555 1234')).toBe('https://wa.me/5492235551234'))
  it('agrega el 9 si falta', () => expect(num('+54 223 555 1234')).toBe('https://wa.me/5492235551234'))
  it('sin teléfono', () => expect(linkWhatsapp('', 'x')).toBeNull())
  it('codifica el mensaje', () => expect(linkWhatsapp('2235551234', 'hola juan')).toContain('text=hola%20juan'))
})

import { edad } from './format'
describe('edad', () => {
  const nac = new Date(1990, 2, 15)
  it('antes del cumpleaños', () => expect(edad(nac, new Date(2026, 2, 14))).toBe(35))
  it('el día del cumpleaños', () => expect(edad(nac, new Date(2026, 2, 15))).toBe(36))
})
