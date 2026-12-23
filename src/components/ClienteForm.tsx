import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { DniDuplicadoError, useClientes, type ClienteInput } from '@/data/clientes'
import { usePlanes } from '@/data/planes'
import { nombreCompleto, soloDigitos } from '@/lib/format'
import type { Cliente } from '@/types'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá el nombre'),
  apellido: z.string().trim().min(1, 'Ingresá el apellido'),
  dni: z
    .string()
    .transform(soloDigitos)
    .pipe(z.string().regex(/^\d{6,9}$/, 'El DNI debe tener entre 6 y 9 números')),
  telefono: z.string().trim().min(6, 'Ingresá un teléfono'),
  email: z.union([z.literal(''), z.email('Email inválido')]),
  planId: z.string().min(1, 'Elegí un plan'),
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
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      nombre: cliente?.nombre ?? '',
      apellido: cliente?.apellido ?? '',
      dni: cliente?.dni ?? '',
      telefono: cliente?.telefono ?? '',
      email: cliente?.email ?? '',
      planId: cliente?.planId ?? '',
      titularId: cliente?.titularId ?? '',
      notas: cliente?.notas ?? '',
    },
  })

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
        planId: v.planId,
        planNombre: plan?.nombre ?? '',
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
        <Input {...register('dni')} inputMode="numeric" />
      </Field>
      <Field label="Teléfono" error={errors.telefono?.message} hint="Para avisos por WhatsApp.">
        <Input {...register('telefono')} type="tel" placeholder="223 555-1234" />
      </Field>
      <Field label="Email" error={errors.email?.message} className="sm:col-span-2">
        <Input {...register('email')} type="email" />
      </Field>
      <Field label="Plan" error={errors.planId?.message} className={esFamiliar ? '' : 'sm:col-span-2'}>
        <Select {...register('planId')}>
          <option value="">Elegí un plan…</option>
          {planesVisibles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
              {p.empresa ? ` (${p.empresa})` : ''}
            </option>
          ))}
        </Select>
      </Field>
      {esFamiliar && (
        <Field
          label="Grupo familiar"
          error={errors.titularId?.message}
          hint={esTitularDeGrupo ? 'Es titular de un grupo.' : 'Si es integrante, elegí el titular (el que paga).'}
        >
          <Select {...register('titularId')} disabled={esTitularDeGrupo}>
            <option value="">Es el titular</option>
            {titulares.map((t) => (
              <option key={t.id} value={t.id}>
                Integrante de {nombreCompleto(t)}
              </option>
            ))}
          </Select>
        </Field>
      )}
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
