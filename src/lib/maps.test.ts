import { describe, expect, it } from 'vitest'
import { esLinkCorto, extraerCoordenadas, formatearDireccion } from './maps'

const placeLink =
  'https://www.google.com/maps/place/F86_fitnessgym/@-38.0228837,-57.5690025,736m/data=!3m1!1e3!4m14!1m7!3m6!1s0x9584dfcac20d61b9:0x31c68a1a654bc4b5!2sF86_fitnessgym!8m2!3d-38.022888!4d-57.5664276!16s%2Fg%2F11wqfj4xll?entry=ttu'

describe('extraerCoordenadas', () => {
  it('prioriza el pin del lugar (!3d!4d) sobre el centro del mapa (@)', () => {
    expect(extraerCoordenadas(placeLink)).toEqual({ lat: -38.022888, lng: -57.5664276 })
  })
  it('usa @lat,lng si no hay pin', () => {
    expect(extraerCoordenadas('https://www.google.com/maps/@-38.0012,-57.5501,15z')).toEqual({ lat: -38.0012, lng: -57.5501 })
  })
  it('lee q=lat,lng', () => {
    expect(extraerCoordenadas('https://maps.google.com/?q=-38.01,-57.55')).toEqual({ lat: -38.01, lng: -57.55 })
  })
  it('lee query= codificado', () => {
    expect(extraerCoordenadas('https://www.google.com/maps/search/?api=1&query=-38.01%2C-57.55')).toEqual({ lat: -38.01, lng: -57.55 })
  })
  it('link corto o sin coordenadas', () => {
    expect(extraerCoordenadas('https://maps.app.goo.gl/abc123')).toBeNull()
  })
})

describe('esLinkCorto', () => {
  it('detecta links cortos', () => {
    expect(esLinkCorto('https://maps.app.goo.gl/abc')).toBe(true)
    expect(esLinkCorto(placeLink)).toBe(false)
  })
})

describe('formatearDireccion', () => {
  it('calle, número y ciudad', () => {
    expect(formatearDireccion({ road: 'Avenida Colón', house_number: '1234', city: 'Mar del Plata' })).toBe('Avenida Colón 1234, Mar del Plata')
  })
  it('sin número', () => {
    expect(formatearDireccion({ road: 'Avenida Juan B. Justo', city: 'Mar del Plata' })).toBe('Avenida Juan B. Justo, Mar del Plata')
  })
  it('sin calle no inventa', () => expect(formatearDireccion({ city: 'Mar del Plata' })).toBeNull())
})

import { direccionPhoton } from './maps'
describe('direccionPhoton', () => {
  it('casa con altura', () => {
    expect(
      formatearDireccion(direccionPhoton({ type: 'house', street: 'Avenida Juan B. Justo', housenumber: '2636', city: 'Mar del Plata' })),
    ).toBe('Avenida Juan B. Justo 2636, Mar del Plata')
  })
  it('resultado que es la calle misma', () => {
    expect(formatearDireccion(direccionPhoton({ type: 'street', name: 'Avenida Colón', city: 'Mar del Plata' }))).toBe(
      'Avenida Colón, Mar del Plata',
    )
  })
})
