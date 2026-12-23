import { describe, expect, it } from 'vitest'
import { dniValido, formatDni, formatTelefono, mostrarTelefono, normalizarTelefono, telefonoValido } from './documentos'

describe('DNI', () => {
  it.each([
    ['35434817', '35.434.817'],
    ['5123456', '5.123.456'],
    ['3543', '3.543'],
    ['35.434.817', '35.434.817'],
    ['354348179', '35.434.817'], // máximo 8 dígitos
    ['', ''],
  ])('%s → %s', (a, b) => expect(formatDni(a)).toBe(b))
  it('valida', () => {
    expect(dniValido('35.434.817')).toBe(true)
    expect(dniValido('12345')).toBe(false)
  })
})

describe('teléfono', () => {
  it.each([
    ['2235053759', '2235053759'],
    ['0223 15 505 3759', '2235053759'],
    ['223 15 505-3759', '2235053759'],
    ['+54 9 223 505 3759', '2235053759'],
    ['011 4567-8901', '1145678901'],
    ['11 15 4567 8901', '1145678901'],
  ])('normaliza %s → %s', (a, b) => expect(normalizarTelefono(a)).toBe(b))

  it.each([
    ['2235053759', '223 505-3759'],
    ['1145678901', '11 4567-8901'],
    ['2254123456', '2254 12-3456'],
    ['3514567890', '351 456-7890'],
  ])('muestra %s → %s', (a, b) => expect(mostrarTelefono(a)).toBe(b))

  it('formatea mientras se escribe', () => {
    expect(formatTelefono('223')).toBe('223')
    expect(formatTelefono('223505')).toBe('223 505')
    expect(formatTelefono('2235053759')).toBe('223 505-3759')
  })

  it('valida', () => {
    expect(telefonoValido('223 505-3759')).toBe(true)
    expect(telefonoValido('0223 15 505 3759')).toBe(true)
    expect(telefonoValido('223505')).toBe(false)
  })
})
