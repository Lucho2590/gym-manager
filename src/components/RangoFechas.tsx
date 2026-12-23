import { endOfDay, startOfDay, startOfMonth, subDays } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { aInputFecha, deInputFecha } from '@/lib/format'

export interface Rango {
  desde: Date
  hasta: Date
}

export const rangoHoy = (): Rango => ({ desde: startOfDay(new Date()), hasta: endOfDay(new Date()) })
export const rangoMes = (): Rango => ({ desde: startOfMonth(new Date()), hasta: endOfDay(new Date()) })

export function RangoFechas({ value, onChange }: { value: Rango; onChange: (r: Rango) => void }) {
  const atajos: [string, () => Rango][] = [
    ['Hoy', rangoHoy],
    ['7 días', () => ({ desde: startOfDay(subDays(new Date(), 6)), hasta: endOfDay(new Date()) })],
    ['Este mes', rangoMes],
  ]
  return (
    <div className="flex flex-wrap items-center gap-2">
      {atajos.map(([label, fn]) => (
        <Button key={label} size="sm" variant="outline" onClick={() => onChange(fn())}>
          {label}
        </Button>
      ))}
      <Input
        type="date"
        className="h-8 w-auto"
        value={aInputFecha(value.desde)}
        onChange={(e) => e.target.value && onChange({ ...value, desde: startOfDay(deInputFecha(e.target.value)) })}
      />
      <span className="text-sm text-zinc-500">a</span>
      <Input
        type="date"
        className="h-8 w-auto"
        value={aInputFecha(value.hasta)}
        onChange={(e) => e.target.value && onChange({ ...value, hasta: endOfDay(deInputFecha(e.target.value)) })}
      />
    </div>
  )
}
