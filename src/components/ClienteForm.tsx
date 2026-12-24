import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { MaskedInput } from '@/components/ui/masked-input'
import { Select } from '@/components/ui/select'
import { DniDuplicadoError, useClientes, type ClienteInput } from '@/data/clientes'
import { usePlanes } from '@/data/planes'
import { useSucursales } from '@/data/sucursales'
import { dniValido, formatDni, formatTelefono, mostrarTelefono, normalizarTelefono, telefonoValido } from '@/lib/documentos'
import { aInputFecha, deInputFecha, formatPesos, nombreCompleto, soloDigitos } from '@/lib/format'
import { resumenPlan } from '@/lib/etiquetas'
import type { Cliente } from '@/types'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá el nombre'),
  apellido: z.string().trim().min(1, 'Ingresá el apellido'),
  dni: z
    .string()
    .transform(soloDigitos)
    .pipe(z.string().refine(dniValido, 'El DNI debe tener entre 6 y 8 números')),
  telefono: z
    .string()
    .refine((t) => soloDigitos(t).length > 0, 'Ingresá un teléfono')
    .refine(telefonoValido, 'Teléfono inválido. Poné código de área y número, ej: 223 123-4567')
    .transform(normalizarTelefono),
  email: z.union([z.literal(''), z.email('Email inválido')]),
  fechaNacimiento: z
    .string()
    .min(1, 'Ingresá la fecha de nacimiento')
    .refine((v) => {
      const d = deInputFecha(v)
      const anio = d.getFullYear()
      return d <= new Date() && anio >= 1900
    }, 'Fecha inválida'),
  planId: z.string().min(1, 'Elegí un plan'),
  sucursalIds: z.array(z.string()).min(1, 'Elegí al menos una sucursal'),
  titularId: z.string(),
  notas: z.string(),
})

type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

export function ClienteForm({
  cliente,
  onSubmit,
  onCancel,
}: {
  cliente?: Cliente
  onSubmit: (input: ClienteInput) => Promise<void>
  onCancel?: () => void
}) {
  const { data: planes } = usePlanes()
  const { data: clientes } = useClientes()
  const { data: todasSucursales, loading: cargandoSucursales } = useSucursales()
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      nombre: cliente?.nombre ?? '',
      apellido: cliente?.apellido ?? '',
      dni: formatDni(cliente?.dni ?? ''),
      telefono: mostrarTelefono(cliente?.telefono ?? ''),
      email: cliente?.email ?? '',
      fechaNacimiento: cliente?.fechaNacimiento ? aInputFecha(cliente.fechaNacimiento) : '',
      planId: cliente?.planId ?? '',
      sucursalIds: cliente?.sucursalIds ?? [],
      titularId: cliente?.titularId ?? '',
      notas: cliente?.notas ?? '',
    },
  })

  // Se muestran las activas y las que el cliente ya tenía (aunque se hayan desactivado).
  const sucursales = todasSucursales.filter((s) => s.activo || cliente?.sucursalIds.includes(s.id))
  const sucursalIds = watch('sucursalIds')
  const toggleSucursal = (id: string) =>
    setValue(
      'sucursalIds',
      sucursalIds.includes(id) ? sucursalIds.filter((x) => x !== id) : [...sucursalIds, id],
      { shouldValidate: true },
    )
  // Si hay una sola sucursal, un cliente nuevo queda habilitado ahí sin tener que marcarla.
  const unicaSucursal = sucursales.length === 1 ? sucursales[0].id : null
  useEffect(() => {
    if (!cliente && unicaSucursal) setValue('sucursalIds', [unicaSucursal])
  }, [cliente, unicaSucursal, setValue])

  const planId = watch('planId')
  const plan = planes.find((p) => p.id === planId)
  const esFamiliar = plan?.tipo === 'familiar'
  // Titulares posibles: clientes del mismo plan familiar que no son integrantes de otro grupo.
  const titulares = esFamiliar
    ? clientes.filter((c) => c.planId === planId && !c.titularId && c.id !== cliente?.id && c.activo)
    : []
  const integrantesDe = (id: string) => clientes.filter((c) => c.titularId === id && c.id !== cliente?.id).length
  // Si este cliente ya es titular de un grupo, no puede pasar a ser integrante de otro.
  const esTitularDeGrupo = !!cliente && clientes.some((c) => c.titularId === cliente.id)

  const planesVisibles = planes.filter((p) => p.activo || p.id === cliente?.planId)

  async function enviar(v: FormOut) {
    const titularId = esFamiliar && v.titularId ? v.titularId : null
    if (titularId && plan?.maxIntegrantes && integrantesDe(titularId) + 2 > plan.maxIntegrantes) {
      setError('titularId', { message: `Ese grupo ya tiene el máximo de ${plan.maxIntegrantes} personas` })
      return
    }
    try {
      await onSubmit({
        nombre: v.nombre,
        apellido: v.apellido,
        dni: v.dni,
        telefono: v.telefono,
        email: v.email.trim().toLowerCase(),
        fechaNacimiento: deInputFecha(v.fechaNacimiento),
        planId: v.planId,
        planNombre: plan?.nombre ?? '',
        sucursalIds: v.sucursalIds,
        titularId,
        notas: v.notas.trim(),
      })
    } catch (err) {
      if (err instanceof DniDuplicadoError) {
        setError('dni', { message: err.message })
      } else {
        throw err
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(enviar)} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nombre" error={errors.nombre?.message}>
        <Input {...register('nombre')} autoFocus />
      </Field>
      <Field label="Apellido" error={errors.apellido?.message}>
        <Input {...register('apellido')} />
      </Field>
      <Field label="DNI" error={errors.dni?.message} hint="Es el número que va a tipear en el molino.">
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
      <Field label="Teléfono" error={errors.telefono?.message} hint="Para avisos por WhatsApp.">
        <Controller
          control={control}
          name="telefono"
          render={({ field }) => (
            <MaskedInput
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              // Al salir del campo se pasa a la forma estándar (sin 0 ni 15): "0223 15 123-4567" → "223 123-4567".
              onBlur={() => {
                if (telefonoValido(field.value)) field.onChange(mostrarTelefono(field.value))
                field.onBlur()
              }}
              format={formatTelefono}
              type="tel"
              inputMode="tel"
              placeholder="223 123-4567"
              aria-invalid={!!errors.telefono}
            />
          )}
        />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <Input {...register('email')} type="email" />
      </Field>
      <Field label="Fecha de nacimiento" error={errors.fechaNacimiento?.message}>
        <Input {...register('fechaNacimiento')} type="date" max={aInputFecha(new Date())} min="1900-01-01" />
      </Field>
      <Field label="Plan" error={errors.planId?.message} className={esFamiliar ? '' : 'sm:col-span-2'}>
        <Controller
          control={control}
          name="planId"
          render={({ field }) => (
            <Select
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              placeholder="Elegí un plan…"
              aria-invalid={!!errors.planId}
              options={planesVisibles.map((p) => ({
                value: p.id,
                label: `${p.nombre}${p.empresa ? ` (${p.empresa})` : ''}`,
                hint: [formatPesos(p.precio), resumenPlan(p)].filter((t) => t !== p.nombre).join(' · '),
              }))}
            />
          )}
        />
      </Field>
      {esFamiliar && (
        <Field
          label="Grupo familiar"
          error={errors.titularId?.message}
          hint={esTitularDeGrupo ? 'Es titular de un grupo.' : 'Si es integrante, elegí el titular (el que paga).'}
        >
          <Controller
            control={control}
            name="titularId"
            render={({ field }) => (
              <Select
                name={field.name}
                value={field.value}
                onValueChange={field.onChange}
                disabled={esTitularDeGrupo}
                options={[
                  { value: '', label: 'Es el titular' },
                  ...titulares.map((t) => ({ value: t.id, label: `Integrante de ${nombreCompleto(t)}` })),
                ]}
              />
            )}
          />
        </Field>
      )}
      <Field
        label="Sucursales habilitadas"
        error={errors.sucursalIds?.message}
        hint="Puede entrar por el molino de estas sucursales."
        className="sm:col-span-2"
      >
        {!cargandoSucursales && sucursales.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Todavía no hay sucursales.{' '}
            <Link to="/sucursales" className="font-medium underline">
              Creá la primera
            </Link>{' '}
            para poder dar de alta clientes.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {sucursales.map((s) => {
              const marcada = sucursalIds.includes(s.id)
              return (
                <label
                  key={s.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    marcada ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-zinc-300 hover:bg-zinc-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-brand-600"
                    checked={marcada}
                    onChange={() => toggleSucursal(s.id)}
                  />
                  {s.nombre}
                </label>
              )
            })}
            {sucursales.length > 2 && (
              <button
                type="button"
                className="px-2 text-sm text-zinc-500 underline hover:text-zinc-800"
                onClick={() =>
                  setValue('sucursalIds', sucursalIds.length === sucursales.length ? [] : sucursales.map((s) => s.id), {
                    shouldValidate: true,
                  })
                }
              >
                {sucursalIds.length === sucursales.length ? 'Ninguna' : 'Todas'}
              </button>
            )}
          </div>
        )}
      </Field>
      <Field label="Notas" className="sm:col-span-2">
        <Textarea {...register('notas')} placeholder="Apto médico, lesiones, observaciones…" />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : cliente ? 'Guardar cambios' : 'Crear cliente'}
        </Button>
      </div>
    </form>
  )
}
