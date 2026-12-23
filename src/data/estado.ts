import { useMemo } from 'react'
import { estadoCuota } from '@/lib/vencimientos'
import type { Cliente, ConfigGeneral, EstadoCuota } from '@/types'
import { useClientes } from './clientes'
import { useConfig } from './config'

export type ClienteConEstado = Cliente & { estado: EstadoCuota }

export function conEstado(c: Cliente, config: ConfigGeneral, hoy = new Date()): ClienteConEstado {
  return { ...c, estado: c.activo ? estadoCuota(c.fechaVencimiento, hoy, config.avisoDiasAntes, config.diasGracia) : 'sin_pago' }
}

/** Todos los clientes con su estado de cuota calculado al día de hoy. */
export function useClientesConEstado() {
  const clientes = useClientes()
  const { data: config } = useConfig()
  const data = useMemo(() => clientes.data.map((c) => conEstado(c, config)), [clientes.data, config])
  return { ...clientes, data, config }
}
