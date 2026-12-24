import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { MaskedInput } from '@/components/ui/masked-input'
import type { DatosPerfil } from '@/data/staff'
import { dniValido, formatDni, formatTelefono, mostrarTelefono, normalizarTelefono, telefonoValido } from '@/lib/documentos'
import { aInputFecha, deInputFecha, soloDigitos } from '@/lib/format'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá tu nombre'),
  apellido: z.string().trim().min(1, 'Ingresá tu apellido'),
  dni: z.string().transform(soloDigitos).pipe(z.string().refine(dniValido, 'El DNI debe tener entre 6 y 8 números')),
  telefono: z
    .string()
    .refine((t) => soloDigitos(t).length > 0, 'Ingresá tu teléfono')
    .refine(telefonoValido, 'Teléfono inválido. Poné código de área y número, ej: 223 123-4567')
    .transform(normalizarTelefono),
  fechaNacimiento: z
    .string()
    .min(1, 'Ingresá tu fecha de nacimiento')
    .refine((v) => {
      const d = deInputFecha(v)
      return d <= new Date() && d.getFullYear() >= 1900
    }, 'Fecha inválida'),
})

type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

/** Datos del miembro del staff que no vienen de Google. Se usa al aceptar la invitación y al completar el perfil. */
export function PerfilStaffForm({
  inicial,
  email,
  textoBoton,
  onSubmit,
}: {
  inicial: Partial<DatosPerfil>
  email: string
  textoBoton: string
  onSubmit: (datos: DatosPerfil) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      nombre: inicial.nombre ?? '',
      apellido: inicial.apellido ?? '',
      dni: formatDni(inicial.dni ?? ''),
      telefono: mostrarTelefono(inicial.telefono ?? ''),
      fechaNacimiento: inicial.fechaNacimiento ? aInputFecha(inicial.fechaNacimiento) : '',
    },
  })

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={handleSubmit((v) =>
        onSubmit({ ...v, fechaNacimiento: deInputFecha(v.fechaNacimiento), nombre: v.nombre.trim(), apellido: v.apellido.trim() }),
      )}
    >
      <Field label="Nombre" error={errors.nombre?.message}>
        <Input {...register('nombre')} autoComplete="given-name" />
      </Field>
      <Field label="Apellido" error={errors.apellido?.message}>
        <Input {...register('apellido')} autoComplete="family-name" />
      </Field>
      <Field label="Email" hint="Es el de tu cuenta de Google." className="sm:col-span-2">
        <Input value={email} disabled readOnly />
      </Field>
      <Field label="DNI" error={errors.dni?.message}>
        <Controller
          control={control}
          name="dni"
          render={({ field }) => (
            <MaskedInput
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              format={formatDni}
              inputMode="numeric"
              autoComplete="off"
              placeholder="12.345.678"
              aria-invalid={!!errors.dni}
            />
          )}
        />
      </Field>
      <Field label="Teléfono" error={errors.telefono?.message}>
        <Controller
          control={control}
          name="telefono"
          render={({ field }) => (
            <MaskedInput
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={() => {
                if (telefonoValido(field.value)) field.onChange(mostrarTelefono(field.value))
                field.onBlur()
              }}
              format={formatTelefono}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="223 123-4567"
              aria-invalid={!!errors.telefono}
            />
          )}
        />
      </Field>
      <Field label="Fecha de nacimiento" error={errors.fechaNacimiento?.message} className="sm:col-span-2">
        <Input {...register('fechaNacimiento')} type="date" max={aInputFecha(new Date())} min="1900-01-01" />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : textoBoton}
        </Button>
      </div>
    </form>
  )
}
