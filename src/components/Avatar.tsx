import { cn } from '@/lib/utils'
import type { MiembroStaff } from '@/types'

export function Avatar({ miembro, size = 'md' }: { miembro: Pick<MiembroStaff, 'nombre' | 'apellido' | 'fotoUrl'>; size?: 'sm' | 'md' }) {
  const iniciales = `${miembro.nombre[0] ?? ''}${miembro.apellido[0] ?? ''}`.toUpperCase() || '?'
  const tam = size === 'sm' ? 'size-8 text-xs' : 'size-10 text-sm'
  return miembro.fotoUrl ? (
    <img src={miembro.fotoUrl} alt="" referrerPolicy="no-referrer" className={cn(tam, 'shrink-0 rounded-full object-cover')} />
  ) : (
    <div className={cn(tam, 'flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700')}>
      {iniciales}
    </div>
  )
}
