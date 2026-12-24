import { describe, expect, it } from 'vitest'
import { dniValido, formatDni, formatTelefono, mostrarTelefono, normalizarTelefono, telefonoValido } from './documentos'

describe('DNI', () => {
  it.each([
    ['12345678', '12.345.678'],
    ['5123456', '5.123.456'],
    ['1234', '1.234'],
    ['12.345.678', '12.345.678'],
    ['123456789', '12.345.678'], // máximo 8 dígitos
    ['', ''],
  ])('%s → %s', (a, b) => expect(formatDni(a)).toBe(b))
  it('valida', () => {
    expect(dniValido('12.345.678')).toBe(true)
    expect(dniValido('12345')).toBe(false)
  })
})

describe('teléfono', () => {
  it.each([
    ['2231234567', '2231234567'],
    ['0223 15 123 4567', '2231234567'],
    ['223 15 123-4567', '2231234567'],
    ['+54 9 223 123 4567', '2231234567'],
    ['011 4567-8901', '1145678901'],
    ['11 15 4567 8901', '1145678901'],
  ])('normaliza %s → %s', (a, b) => expect(normalizarTelefono(a)).toBe(b))

  it.each([
    ['2231234567', '223 123-4567'],
    ['1145678901', '11 4567-8901'],
    ['2254123456', '2254 12-3456'],
    ['3514567890', '351 456-7890'],
  ])('muestra %s → %s', (a, b) => expect(mostrarTelefono(a)).toBe(b))

  it('formatea mientras se escribe', () => {
    expect(formatTelefono('223')).toBe('223')
    expect(formatTelefono('223123')).toBe('223 123')
    expect(formatTelefono('2231234567')).toBe('223 123-4567')
  })

  it('valida', () => {
    expect(telefonoValido('223 123-4567')).toBe(true)
    expect(telefonoValido('0223 15 123 4567')).toBe(true)
    expect(telefonoValido('223123')).toBe(false)
  })
})
