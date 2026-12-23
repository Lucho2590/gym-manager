import { useLayoutEffect, useRef, type InputHTMLAttributes } from 'react'
import { Input } from './input'

const cuentaDigitos = (s: string) => (s.match(/\d/g) ?? []).length

/** Posición en `texto` justo después del dígito número `n` (para no perder el cursor al reformatear). */
function posicionTrasDigitos(texto: string, n: number) {
  if (n <= 0) return 0
  let vistos = 0
  for (let i = 0; i < texto.length; i++) {
    if (/\d/.test(texto[i]) && ++vistos === n) return i + 1
  }
  return texto.length
}

/**
 * Input que formatea mientras se escribe (DNI con puntos, teléfono con espacios y guion)
 * sin hacer saltar el cursor al final cuando se edita en el medio.
 */
export function MaskedInput({
  value,
  onValueChange,
  format,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string
  onValueChange: (formateado: string) => void
  format: (texto: string) => string
}) {
  const ref = useRef<HTMLInputElement>(null)
  const cursor = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (cursor.current !== null && ref.current && document.activeElement === ref.current) {
      const pos = posicionTrasDigitos(ref.current.value, cursor.current)
      ref.current.setSelectionRange(pos, pos)
      cursor.current = null
    }
  })

  return (
    <Input
      {...props}
      ref={ref}
      value={value}
      onChange={(e) => {
        const crudo = e.target.value
        let antes = cuentaDigitos(crudo.slice(0, e.target.selectionStart ?? crudo.length))
        let resultado = format(crudo)
        // Se borró solo un separador (punto, espacio, guion): el formato lo volvería a poner y
        // "no pasaría nada". En ese caso borramos el número que estaba antes del separador.
        if (resultado === value && crudo.length < value.length && antes > 0) {
          const digitos = crudo.replace(/\D/g, '')
          resultado = format(digitos.slice(0, antes - 1) + digitos.slice(antes))
          antes -= 1
        }
        cursor.current = antes
        onValueChange(resultado)
      }}
    />
  )
}
