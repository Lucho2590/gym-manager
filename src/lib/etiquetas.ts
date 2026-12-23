import type { MotivoAcceso, Plan, Prorrateo, ReglaVencimiento, TipoPlan } from '@/types'

export const etiquetaMotivo = (m: MotivoAcceso) =>
  ({
    ok: 'Ingresó',
    vencida: 'Cuota vencida',
    sin_pago: 'Sin pagos',
    no_existe: 'DNI no registrado',
    inactivo: 'Cliente inactivo',
    limite_semanal: 'Límite semanal',
    otra_sucursal: 'Otra sucursal',
  })[m] ?? m

export const etiquetaTipo: Record<TipoPlan, string> = {
  libre: 'Pase libre',
  semanal: 'Días por semana',
  familiar: 'Familiar',
  convenio: 'Convenio',
}

export const etiquetaRegla: Record<ReglaVencimiento, string> = {
  aniversario: 'Mismo día del mes siguiente',
  mes_calendario: 'Mes calendario',
}

export const etiquetaProrrateo: Record<Prorrateo, string> = {
  ninguno: 'Sin prorrateo',
  mitad: 'Mitad si empieza después del 15',
  dias: 'Proporcional a los días',
}

export function resumenPlan(p: Plan) {
  const partes: string[] = [etiquetaTipo[p.tipo]]
  if (p.tipo === 'semanal' && p.diasPorSemana) partes[0] = `${p.diasPorSemana} veces por semana`
  if (p.tipo === 'familiar' && p.maxIntegrantes) partes.push(`hasta ${p.maxIntegrantes} personas`)
  if (p.tipo === 'convenio' && p.empresa) partes.push(p.empresa)
  return partes.join(' · ')
}

export function resumenVencimiento(p: Plan) {
  if (p.reglaVencimiento === 'aniversario') return 'Vence el mismo día del mes siguiente'
  const pr = p.prorrateo === 'ninguno' ? '' : ` · ${etiquetaProrrateo[p.prorrateo].toLowerCase()}`
  return `Se paga del 1 al ${p.diaLimitePago}${pr}`
}
