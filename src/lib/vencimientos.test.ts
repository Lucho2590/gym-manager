import { describe, expect, it } from 'vitest'
import { calcularPago, estadoCuota } from './vencimientos'
import type { Plan } from '@/types'

const d = (dia: number, mes: number, anio = 2026) => new Date(anio, mes - 1, dia)

const aniversario: Pick<Plan, 'precio' | 'reglaVencimiento' | 'diaLimitePago' | 'prorrateo'> = {
  precio: 30000,
  reglaVencimiento: 'aniversario',
  diaLimitePago: 10,
  prorrateo: 'ninguno',
}
const calendario = (prorrateo: Plan['prorrateo']) => ({
  ...aniversario,
  reglaVencimiento: 'mes_calendario' as const,
  prorrateo,
})

describe('aniversario', () => {
  it('primer pago vence el mismo día del mes siguiente', () => {
    const r = calcularPago(aniversario, null, d(5, 3))
    expect(r.periodoHasta).toEqual(d(5, 4))
    expect(r.montoSugerido).toBe(30000)
    expect(r.proporcional).toBe(false)
  })

  it('31 de enero vence el último día de febrero', () => {
    expect(calcularPago(aniversario, null, d(31, 1)).periodoHasta).toEqual(d(28, 2))
  })

  it('pago adelantado suma un mes al vencimiento actual', () => {
    const r = calcularPago(aniversario, d(5, 4), d(1, 4))
    expect(r.periodoDesde).toEqual(d(5, 4))
    expect(r.periodoHasta).toEqual(d(5, 5))
  })

  it('pago el mismo día del vencimiento conserva el día', () => {
    expect(calcularPago(aniversario, d(5, 4), d(5, 4)).periodoHasta).toEqual(d(5, 5))
  })

  it('pago tarde cuenta un mes desde la fecha de pago', () => {
    const r = calcularPago(aniversario, d(5, 4), d(20, 4))
    expect(r.periodoDesde).toEqual(d(20, 4))
    expect(r.periodoHasta).toEqual(d(20, 5))
  })

  it('dentro de los días de gracia sigue contando desde el vencimiento', () => {
    expect(calcularPago(aniversario, d(5, 4), d(8, 4), 3).periodoHasta).toEqual(d(5, 5))
    expect(calcularPago(aniversario, d(5, 4), d(9, 4), 3).periodoHasta).toEqual(d(9, 5))
  })
})

describe('mes calendario', () => {
  it('alta el 18/12 con prorrateo "mitad": paga 50% y vence el 10/01', () => {
    const r = calcularPago(calendario('mitad'), null, d(18, 12))
    expect(r.montoSugerido).toBe(15000)
    expect(r.proporcional).toBe(true)
    expect(r.periodoHasta).toEqual(d(10, 1, 2027))
  })

  it('alta el 10/12 con prorrateo "mitad": paga completo', () => {
    const r = calcularPago(calendario('mitad'), null, d(10, 12))
    expect(r.montoSugerido).toBe(30000)
    expect(r.proporcional).toBe(false)
    expect(r.periodoHasta).toEqual(d(10, 1, 2027))
  })

  it('alta el 18/12 con prorrateo "dias": 14 de 31 días', () => {
    const r = calcularPago(calendario('dias'), null, d(18, 12))
    expect(r.montoSugerido).toBe(Math.round((30000 * 14) / 31))
    expect(r.proporcional).toBe(true)
  })

  it('sin prorrateo cobra el mes completo', () => {
    expect(calcularPago(calendario('ninguno'), null, d(25, 12)).montoSugerido).toBe(30000)
  })

  it('paga enero el 05/01 → vence el 10/02', () => {
    const r = calcularPago(calendario('mitad'), d(10, 1, 2027), d(5, 1, 2027))
    expect(r.periodoHasta).toEqual(d(10, 2, 2027))
    expect(r.montoSugerido).toBe(30000)
    expect(r.proporcional).toBe(false)
  })

  it('paga febrero por adelantado el 28/01 → vence el 10/03', () => {
    const r = calcularPago(calendario('mitad'), d(10, 2), d(28, 1))
    expect(r.periodoHasta).toEqual(d(10, 3))
    expect(r.montoSugerido).toBe(30000)
  })

  it('vuelve después de dejar de pagar: cubre el mes en curso, con prorrateo', () => {
    const r = calcularPago(calendario('mitad'), d(10, 1), d(20, 3))
    expect(r.periodoHasta).toEqual(d(10, 4))
    expect(r.montoSugerido).toBe(15000)
  })

  it('respeta el día límite configurado y meses cortos', () => {
    const plan = { ...calendario('ninguno'), diaLimitePago: 31 }
    expect(calcularPago(plan, null, d(3, 1)).periodoHasta).toEqual(d(28, 2))
  })
})

describe('estadoCuota', () => {
  const hoy = d(10, 6)
  it('sin pago', () => expect(estadoCuota(null, hoy, 5)).toBe('sin_pago'))
  it('al día', () => expect(estadoCuota(d(20, 6), hoy, 5)).toBe('al_dia'))
  it('por vencer', () => expect(estadoCuota(d(14, 6), hoy, 5)).toBe('por_vencer'))
  it('vence hoy = por vencer', () => expect(estadoCuota(d(10, 6), hoy, 5)).toBe('por_vencer'))
  it('vencida', () => expect(estadoCuota(d(9, 6), hoy, 5)).toBe('vencida'))
  it('vencida pero dentro de la gracia', () => expect(estadoCuota(d(9, 6), hoy, 5, 2)).toBe('por_vencer'))
})
