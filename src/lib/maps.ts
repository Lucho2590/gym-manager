export interface Coordenadas {
  lat: number
  lng: number
}

const enRango = (c: Coordenadas) => Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180

const NUM = '(-?\\d{1,3}(?:\\.\\d+)?)'

/**
 * Saca las coordenadas de un link largo de Google Maps. Prioridad:
 * 1. `!3d<lat>!4d<lng>`: el pin del lugar (es lo más preciso).
 * 2. `q=`, `query=`, `ll=`, `destination=` con "lat,lng".
 * 3. `@lat,lng`: el centro del mapa en pantalla.
 */
export function extraerCoordenadas(link: string): Coordenadas | null {
  let texto = link
  try {
    texto = decodeURIComponent(link)
  } catch {
    // Si no se puede decodificar, se busca en el texto tal cual.
  }
  const intentos = [
    new RegExp(`!3d${NUM}!4d${NUM}`),
    new RegExp(`[?&](?:q|query|ll|destination)=${NUM},\\s*${NUM}`),
    new RegExp(`@${NUM},${NUM}`),
  ]
  for (const re of intentos) {
    const m = texto.match(re)
    if (m) {
      const c = { lat: Number(m[1]), lng: Number(m[2]) }
      if (enRango(c)) return c
    }
  }
  return null
}

/** Links cortos (maps.app.goo.gl, goo.gl, g.co): no traen datos, solo redirigen. */
export function esLinkCorto(link: string): boolean {
  try {
    const host = new URL(link.trim()).hostname.toLowerCase()
    return host === 'maps.app.goo.gl' || host === 'goo.gl' || host === 'g.co'
  } catch {
    return false
  }
}

interface NominatimAddress {
  road?: string
  pedestrian?: string
  house_number?: string
  city?: string
  town?: string
  village?: string
  suburb?: string
}

/** "Avenida Juan B. Justo 1234, Mar del Plata" a partir de la respuesta de Nominatim. */
export function formatearDireccion(a: NominatimAddress): string | null {
  const calle = a.road ?? a.pedestrian
  if (!calle) return null
  const ciudad = a.city ?? a.town ?? a.village ?? a.suburb
  return [a.house_number ? `${calle} ${a.house_number}` : calle, ciudad].filter(Boolean).join(', ')
}

interface PhotonProps {
  type?: string
  name?: string
  street?: string
  housenumber?: string
  city?: string
  town?: string
  village?: string
  district?: string
}

/** Convierte un resultado de Photon al mismo formato que Nominatim. */
export function direccionPhoton(p: PhotonProps): NominatimAddress {
  return {
    road: p.street ?? (p.type === 'street' ? p.name : undefined),
    house_number: p.housenumber,
    city: p.city ?? p.town ?? p.village ?? p.district,
  }
}

async function consultarPhoton({ lat, lng }: Coordenadas, signal?: AbortSignal): Promise<NominatimAddress | null> {
  const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=default&limit=1`, { signal })
  if (!res.ok) return null
  const data = (await res.json()) as { features?: { properties: PhotonProps }[] }
  const props = data.features?.[0]?.properties
  return props ? direccionPhoton(props) : null
}

async function consultarNominatim({ lat, lng }: Coordenadas, signal?: AbortSignal): Promise<NominatimAddress | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=es&lat=${lat}&lon=${lng}`
  const res = await fetch(url, { signal })
  if (!res.ok) return null
  const data = (await res.json()) as { address?: NominatimAddress }
  return data.address ?? null
}

/**
 * Dirección de unas coordenadas con datos de OpenStreetMap (gratis, sin API key; se consulta solo al pegar un link).
 * 1. Photon (komoot): estima la altura de la calle aunque la cuadra no tenga números cargados.
 * 2. Nominatim: respaldo si Photon falla o no encuentra la calle.
 * Se prefiere el primer resultado que traiga altura; si ninguno la trae, el primero que tenga calle.
 */
export async function direccionDeCoordenadas(coords: Coordenadas, signal?: AbortSignal): Promise<string | null> {
  let sinAltura: NominatimAddress | null = null
  for (const consultar of [consultarPhoton, consultarNominatim]) {
    let a: NominatimAddress | null = null
    try {
      a = await consultar(coords, signal)
    } catch (e) {
      if (signal?.aborted) throw e
      console.warn('Geocodificación falló, pruebo la siguiente', e)
    }
    if (!a?.road) continue
    if (a.house_number) return formatearDireccion(a)
    sinAltura ??= a
  }
  return sinAltura ? formatearDireccion(sinAltura) : null
}
