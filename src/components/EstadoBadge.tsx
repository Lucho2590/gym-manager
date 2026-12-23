import { Badge } from '@/components/ui/badge'
import type { EstadoCuota } from '@/types'

const map: Record<EstadoCuota, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  al_dia: { label: 'Al día', variant: 'success' },
  por_vencer: { label: 'Por vencer', variant: 'warning' },
  vencida: { label: 'Vencida', variant: 'danger' },
  sin_pago: { label: 'Sin pagos', variant: 'default' },
}

export function EstadoBadge({ estado }: { estado: EstadoCuota }) {
  const { label, variant } = map[estado]
  return <Badge variant={variant}>{label}</Badge>
}

export const etiquetaEstado = (e: EstadoCuota) => map[e].label
