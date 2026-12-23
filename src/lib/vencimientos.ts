import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  getDate,
  getDaysInMonth,
  startOfDay,
  startOfMonth,
} from 'date-fns'
import type { EstadoCuota, Plan } from '@/types'

export interface CalculoPago {
  montoSugerido: number
  /** Desde cuándo cubre este pago. */
  periodoDesde: Date
  /** Nuevo vencimiento del cliente (último día en que puede entrar). */
  periodoHasta: Date
  /** true si el monto es una fracción del precio (alta a mitad de mes). */
  proporcional: boolean
  /** Texto corto que explica cómo se calculó, para mostrar en el formulario. */
  detalle: string
}

type PlanParaCalculo = Pick<Plan, 'precio' | 'reglaVencimiento' | 'diaLimitePago' | 'prorrateo'>

/** Mes 0-indexado absoluto (año * 12 + mes) para comparar meses fácilmente. */
const indiceMes = (d: Date) => d.getFullYear() * 12 + d.getMonth()
const desdeIndiceMes = (i: number) => new Date(Math.floor(i / 12), i % 12, 1)

/** Día `dia` del mes indicado, recortado al último día si el mes es más corto. */
function diaDelMes(primerDia: Date, dia: number): Date {
  const d = Math.min(Math.max(1, dia), getDaysInMonth(primerDia))
  return new Date(primerDia.getFullYear(), primerDia.getMonth(), d)
}

/**
 * Calcula cuánto cobrar y hasta cuándo extiende la cuota un pago.
 *
 * - Aniversario: vence el mismo día del mes siguiente. Si renueva a tiempo (antes del
 *   vencimiento o dentro de los días de gracia), se suma un mes al vencimiento actual;
 *   si paga tarde, se cuenta un mes desde la fecha de pago.
 * - Mes calendario: cada cuota cubre un mes y vence el día `diaLimitePago` del mes
 *   siguiente. En el primer pago (o al volver después de dejar de pagar) se prorratea
 *   el mes en curso según `prorrateo`.
 */
export function calcularPago(
  plan: PlanParaCalculo,
  vencimientoActual: Date | null,
  fechaPago: Date,
  diasGracia = 0,
): CalculoPago {
  const pago = startOfDay(fechaPago)
  const venc = vencimientoActual ? startOfDay(vencimientoActual) : null
  const aTiempo = venc !== null && differenceInCalendarDays(pago, venc) <= diasGracia

  if (plan.reglaVencimiento === 'aniversario') {
    if (venc && aTiempo) {
      return {
        montoSugerido: plan.precio,
        periodoDesde: venc,
        periodoHasta: addMonths(venc, 1),
        proporcional: false,
        detalle: 'Renovación: se suma un mes al vencimiento actual.',
      }
    }
    return {
      montoSugerido: plan.precio,
      periodoDesde: pago,
      periodoHasta: addMonths(pago, 1),
      proporcional: false,
      detalle: venc
        ? 'Pago fuera de término: un mes desde hoy.'
        : 'Primer pago: vence el mismo día del mes que viene.',
    }
  }

  // Mes calendario
  const mesPago = indiceMes(pago)
  let mesCubierto: number
  let esAlta: boolean
  if (venc && aTiempo) {
    // El vencimiento cae en el mes siguiente al último mes pago.
    const ultimoMesPago = indiceMes(venc) - 1
    mesCubierto = Math.max(ultimoMesPago + 1, mesPago)
    esAlta = false
  } else {
    mesCubierto = mesPago
    esAlta = true
  }

  const inicioMes = desdeIndiceMes(mesCubierto)
  const periodoHasta = diaDelMes(desdeIndiceMes(mesCubierto + 1), plan.diaLimitePago || 10)
  const periodoDesde = mesCubierto === mesPago ? (esAlta ? pago : startOfMonth(pago)) : inicioMes

  let monto = plan.precio
  let proporcional = false
  let detalle = esAlta
    ? venc
      ? 'Reingreso: cubre el mes en curso.'
      : 'Primer pago: cubre el mes en curso.'
    : 'Cuota mensual.'

  if (esAlta && mesCubierto === mesPago) {
    const dia = getDate(pago)
    const diasMes = getDaysInMonth(pago)
    if (plan.prorrateo === 'mitad' && dia > 15) {
      monto = plan.precio / 2
      proporcional = true
      detalle += ' Empieza después del 15: se cobra la mitad.'
    } else if (plan.prorrateo === 'dias' && dia > 1) {
      const restantes = diasMes - dia + 1
      monto = (plan.precio * restantes) / diasMes
      proporcional = true
      detalle += ` Proporcional a ${restantes} de ${diasMes} días.`
    }
  }

  return {
    montoSugerido: Math.round(monto),
    periodoDesde,
    periodoHasta,
    proporcional,
    detalle,
  }
}

/**
 * Estado de la cuota a una fecha dada.
 * - sin_pago: nunca pagó.
 * - vencida: pasó el vencimiento más los días de gracia.
 * - por_vencer: vence dentro de `avisoDiasAntes` días (o está dentro de la gracia).
 */
export function estadoCuota(
  vencimiento: Date | null,
  hoy: Date,
  avisoDiasAntes: number,
  diasGracia = 0,
): EstadoCuota {
  if (!vencimiento) return 'sin_pago'
  const diff = differenceInCalendarDays(vencimiento, hoy)
  if (diff < -diasGracia) return 'vencida'
  if (diff <= avisoDiasAntes) return 'por_vencer'
  return 'al_dia'
}

/** Último día en que puede entrar contando la gracia. */
export function ultimoDiaHabilitado(vencimiento: Date, diasGracia = 0): Date {
  return addDays(startOfDay(vencimiento), diasGracia)
}
