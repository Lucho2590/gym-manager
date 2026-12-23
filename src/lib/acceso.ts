import { differenceInCalendarDays, format, startOfWeek } from 'date-fns'
import type { Cliente, ConfigGeneral, MotivoAcceso, Plan } from '@/types'
import { estadoCuota } from './vencimientos'

export interface EvaluacionAcceso {
  permitido: boolean
  motivo: MotivoAcceso
  /** Mensaje principal para la pantalla del molino. */
  mensaje: string
  /** Aviso secundario (ej. "Tu cuota vence el 10/01"). */
  aviso?: string
}

const ddmm = (d: Date) => format(d, 'dd/MM')
const claveDia = (d: Date) => format(d, 'yyyy-MM-dd')

/** Lunes de la semana de `hoy` (inicio de la ventana para planes con límite semanal). */
export const inicioSemana = (hoy: Date) => startOfWeek(hoy, { weekStartsOn: 1 })

/**
 * Decide si un cliente puede pasar por el molino.
 *
 * @param ingresosSemana fechas de los ingresos *permitidos* del cliente desde el lunes, en cualquier sucursal.
 *   Para planes semanales se cuentan días distintos: volver a entrar el mismo día no suma.
 */
export function evaluarAcceso(
  cliente: Pick<Cliente, 'nombre' | 'activo' | 'fechaVencimiento' | 'sucursalIds'> | null,
  plan: Pick<Plan, 'tipo' | 'diasPorSemana'> | null,
  ingresosSemana: Date[],
  hoy: Date,
  config: Pick<ConfigGeneral, 'avisoDiasAntes' | 'diasGracia'>,
  /** Sucursal del molino donde se tipeó el DNI. */
  sucursal: { id: string; nombre: string },
): EvaluacionAcceso {
  if (!cliente) {
    return { permitido: false, motivo: 'no_existe', mensaje: 'Ese DNI no está registrado en este gimnasio. Consultá en recepción.' }
  }
  if (!cliente.activo) {
    return { permitido: false, motivo: 'inactivo', mensaje: `${cliente.nombre}, tu cuenta está inactiva. Pasá por recepción.` }
  }
  if (!cliente.sucursalIds.includes(sucursal.id)) {
    return {
      permitido: false,
      motivo: 'otra_sucursal',
      mensaje: `${cliente.nombre}, tu plan no incluye la sucursal ${sucursal.nombre}. Consultá en recepción.`,
    }
  }
  const venc = cliente.fechaVencimiento
  if (!venc) {
    return { permitido: false, motivo: 'sin_pago', mensaje: `${cliente.nombre}, no registramos pagos. Pasá por recepción.` }
  }

  const estado = estadoCuota(venc, hoy, config.avisoDiasAntes, config.diasGracia)
  if (estado === 'vencida') {
    return {
      permitido: false,
      motivo: 'vencida',
      mensaje: `${cliente.nombre}, tu cuota venció el ${ddmm(venc)}. Pasá por recepción.`,
    }
  }

  if (plan?.tipo === 'semanal' && plan.diasPorSemana) {
    const desde = inicioSemana(hoy)
    const dias = new Set(
      ingresosSemana.filter((f) => f >= desde && f <= hoy).map(claveDia),
    )
    if (!dias.has(claveDia(hoy)) && dias.size >= plan.diasPorSemana) {
      return {
        permitido: false,
        motivo: 'limite_semanal',
        mensaje: `${cliente.nombre}, ya usaste tus ${plan.diasPorSemana} días de esta semana.`,
      }
    }
  }

  let aviso: string | undefined
  const diff = differenceInCalendarDays(venc, hoy)
  if (diff < 0) aviso = `Tu cuota venció el ${ddmm(venc)}. Regularizala en recepción.`
  else if (diff === 0) aviso = 'Tu cuota vence hoy.'
  else if (estado === 'por_vencer') aviso = `Tu cuota vence el ${ddmm(venc)}.`

  return { permitido: true, motivo: 'ok', mensaje: `¡Bienvenido/a, ${cliente.nombre}!`, aviso }
}
