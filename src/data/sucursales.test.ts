import { describe, expect, it } from 'vitest'
import { esLinkGoogleMaps } from './sucursales'

describe('esLinkGoogleMaps', () => {
  it.each([
    'https://maps.app.goo.gl/abc123XYZ',
    'https://www.google.com/maps/place/Av.+Juan+B.+Justo+1234,+Mar+del+Plata',
    'https://www.google.com.ar/maps/@-38.0,-57.5,15z',
    'https://maps.google.com/?q=-38.0,-57.5',
    'https://goo.gl/maps/abc',
    ' https://maps.app.goo.gl/abc ',
  ])('acepta %s', (u) => expect(esLinkGoogleMaps(u)).toBe(true))

  it.each(['hola', 'https://example.com/maps', 'https://evil-google.com/maps', 'javascript:alert(1)', 'ftp://maps.google.com'])(
    'rechaza %s',
    (u) => expect(esLinkGoogleMaps(u)).toBe(false),
  )
})
