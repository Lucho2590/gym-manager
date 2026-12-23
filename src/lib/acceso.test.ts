import { describe, expect, it } from 'vitest'
import { evaluarAcceso } from './acceso'

const d = (dia: number, mes: number, hora = 10) => new Date(2026, mes - 1, dia, hora)
const config = { avisoDiasAntes: 5, diasGracia: 0 }
const centro = { id: 'centro', nombre: 'Centro' }
const puerto = { id: 'puerto', nombre: 'Puerto' }
const cliente = { nombre: 'Juan', activo: true, fechaVencimiento: new Date(2026, 5, 30), sucursalIds: ['centro'] }
const libre = { tipo: 'libre' as const }
const tresVeces = { tipo: 'semanal' as const, diasPorSemana: 3 }

// Miércoles 10/06/2026
const hoy = d(10, 6)

describe('evaluarAcceso', () => {
  it('DNI inexistente', () => {
    const r = evaluarAcceso(null, null, [], hoy, config, centro)
    expect(r).toMatchObject({ permitido: false, motivo: 'no_existe' })
    expect(r.mensaje).toContain('no está registrado en este gimnasio')
  })

  it('no habilitado en esta sucursal', () => {
    const r = evaluarAcceso(cliente, libre, [], hoy, config, puerto)
    expect(r).toMatchObject({ permitido: false, motivo: 'otra_sucursal' })
    expect(r.mensaje).toContain('Puerto')
  })

  it('habilitado en varias sucursales', () => {
    const multi = { ...cliente, sucursalIds: ['centro', 'puerto'] }
    expect(evaluarAcceso(multi, libre, [], hoy, config, puerto).permitido).toBe(true)
    expect(evaluarAcceso(multi, libre, [], hoy, config, centro).permitido).toBe(true)
  })

  it('cliente inactivo', () => {
    expect(evaluarAcceso({ ...cliente, activo: false }, libre, [], hoy, config, centro).motivo).toBe('inactivo')
  })

  it('nunca pagó', () => {
    expect(evaluarAcceso({ ...cliente, fechaVencimiento: null }, libre, [], hoy, config, centro).motivo).toBe('sin_pago')
  })

  it('cuota al día pasa sin aviso', () => {
    const r = evaluarAcceso(cliente, libre, [], hoy, config, centro)
    expect(r).toMatchObject({ permitido: true, motivo: 'ok' })
    expect(r.aviso).toBeUndefined()
  })

  it('cuota por vencer pasa con aviso', () => {
    const r = evaluarAcceso({ ...cliente, fechaVencimiento: new Date(2026, 5, 13) }, libre, [], hoy, config, centro)
    expect(r.permitido).toBe(true)
    expect(r.aviso).toContain('13/06')
  })

  it('vence hoy: pasa', () => {
    const r = evaluarAcceso({ ...cliente, fechaVencimiento: new Date(2026, 5, 10) }, libre, [], hoy, config, centro)
    expect(r.permitido).toBe(true)
    expect(r.aviso).toBe('Tu cuota vence hoy.')
  })

  it('cuota vencida no pasa', () => {
    const r = evaluarAcceso({ ...cliente, fechaVencimiento: new Date(2026, 5, 9) }, libre, [], hoy, config, centro)
    expect(r).toMatchObject({ permitido: false, motivo: 'vencida' })
    expect(r.mensaje).toContain('09/06')
  })

  it('plan 3x semana: 2 días usados, pasa', () => {
    expect(evaluarAcceso(cliente, tresVeces, [d(8, 6), d(9, 6)], hoy, config, centro).permitido).toBe(true)
  })

  it('plan 3x semana: 3 días usados, el 4º se rechaza', () => {
    const r = evaluarAcceso(cliente, tresVeces, [d(8, 6), d(9, 6), d(10, 6)], d(11, 6), config, centro)
    expect(r).toMatchObject({ permitido: false, motivo: 'limite_semanal' })
  })

  it('plan 3x semana: dos ingresos en el mismo día cuentan como uno', () => {
    const r = evaluarAcceso(cliente, tresVeces, [d(8, 6), d(8, 6, 19), d(9, 6), d(9, 6, 18)], d(11, 6), config, centro)
    expect(r.permitido).toBe(true)
  })

  it('plan 3x semana: volver a entrar el mismo día no suma', () => {
    const r = evaluarAcceso(cliente, tresVeces, [d(8, 6), d(9, 6), d(10, 6, 8)], hoy, config, centro)
    expect(r.permitido).toBe(true)
  })

  it('plan 3x semana: los ingresos de la semana anterior no cuentan', () => {
    // 7/6 es domingo de la semana anterior
    const r = evaluarAcceso(cliente, tresVeces, [d(5, 6), d(6, 6), d(7, 6)], hoy, config, centro)
    expect(r.permitido).toBe(true)
  })
})
