import { format, formatDistanceToNowStrict } from 'date-fns'
import { es } from 'date-fns/locale'

const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

export const formatPesos = (n: number) => pesos.format(n)
export const formatFecha = (d: Date | null | undefined) => (d ? format(d, 'dd/MM/yyyy') : '—')
export const formatFechaHora = (d: Date | null | undefined) => (d ? format(d, 'dd/MM/yyyy HH:mm') : '—')
export const formatHora = (d: Date) => format(d, 'HH:mm')
export const formatRelativo = (d: Date) => formatDistanceToNowStrict(d, { locale: es, addSuffix: true })
export const formatMes = (d: Date) => format(d, "MMMM yyyy", { locale: es })

/** "2026-12-23" para inputs type=date (en hora local). */
export const aInputFecha = (d: Date) => format(d, 'yyyy-MM-dd')
/** Lee un input type=date como fecha local (no UTC). */
export const deInputFecha = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const nombreCompleto = (c: { nombre: string; apellido: string }) => `${c.nombre} ${c.apellido}`.trim()

/** Deja solo dígitos (para DNI y teléfono). */
export const soloDigitos = (s: string) => s.replace(/\D/g, '')
