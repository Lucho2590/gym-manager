import * as S from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface OpcionSelect {
  value: string
  label: ReactNode
  /** Texto chico debajo de la opción (solo en la lista desplegada). */
  hint?: ReactNode
  disabled?: boolean
}

// Radix no permite una opción con value "": la representamos con este valor interno.
const VACIO = '__vacio__'
const aRadix = (v: string) => (v === '' ? VACIO : v)
const deRadix = (v: string) => (v === VACIO ? '' : v)

/**
 * Desplegable de la app. Se ve igual en todos los sistemas operativos y navegadores
 * (no usa el <select> nativo). Para formularios con react-hook-form, usarlo con <Controller>.
 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Elegí una opción',
  disabled,
  className,
  name,
  id,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: {
  value: string
  onValueChange: (value: string) => void
  options: OpcionSelect[]
  placeholder?: string
  disabled?: boolean
  className?: string
  name?: string
  id?: string
  'aria-label'?: string
  'aria-invalid'?: boolean
}) {
  const hayVacio = options.some((o) => o.value === '')
  // Si el valor es "" y no existe una opción vacía, se muestra el placeholder.
  const valorRadix = value === '' && !hayVacio ? undefined : aRadix(value)
  return (
    <S.Root value={valorRadix} onValueChange={(v) => onValueChange(deRadix(v))} disabled={disabled} name={name}>
      <S.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        className={cn(
          'flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-left text-sm shadow-xs',
          'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20',
          'data-[placeholder]:text-zinc-400 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500',
          'aria-[invalid=true]:border-red-400',
          '[&>span]:truncate',
          className,
        )}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-zinc-400" />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={4}
          className={cn(
            'z-[60] max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden',
            'rounded-xl border border-zinc-200 bg-white text-sm shadow-lg',
            'data-[state=open]:animate-[desplegar_120ms_ease-out]',
          )}
        >
          <S.ScrollUpButton className="flex h-6 items-center justify-center text-zinc-400">
            <ChevronUp className="size-4" />
          </S.ScrollUpButton>
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={aRadix(o.value)}
                disabled={o.disabled}
                className={cn(
                  'relative flex cursor-pointer select-none flex-col rounded-lg py-2 pl-8 pr-3 outline-none',
                  'data-[highlighted]:bg-brand-50 data-[highlighted]:text-brand-700',
                  'data-[state=checked]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
                )}
              >
                <span className="absolute left-2 top-2.5 flex size-4 items-center justify-center">
                  <S.ItemIndicator>
                    <Check className="size-4 text-brand-600" />
                  </S.ItemIndicator>
                </span>
                <S.ItemText>{o.label}</S.ItemText>
                {o.hint && <span className="text-xs font-normal text-zinc-500">{o.hint}</span>}
              </S.Item>
            ))}
          </S.Viewport>
          <S.ScrollDownButton className="flex h-6 items-center justify-center text-zinc-400">
            <ChevronDown className="size-4" />
          </S.ScrollDownButton>
        </S.Content>
      </S.Portal>
    </S.Root>
  )
}
