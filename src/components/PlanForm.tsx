import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import type { PlanInput } from '@/data/planes'
import { etiquetaProrrateo, etiquetaRegla, etiquetaTipo } from '@/lib/etiquetas'
import type { Plan, Prorrateo, ReglaVencimiento, TipoPlan } from '@/types'

const schema = z
  .object({
    nombre: z.string().trim().min(1, 'Ingresá un nombre'),
    descripcion: z.string(),
    precio: z.coerce.number<string>().min(0, 'Precio inválido'),
    tipo: z.enum(['libre', 'semanal', 'familiar', 'convenio']),
    diasPorSemana: z.coerce.number<string>(),
    maxIntegrantes: z.coerce.number<string>(),
    empresa: z.string(),
    reglaVencimiento: z.enum(['aniversario', 'mes_calendario']),
    diaLimitePago: z.coerce.number<string>().int().min(1, 'Entre 1 y 28').max(28, 'Entre 1 y 28'),
    prorrateo: z.enum(['ninguno', 'mitad', 'dias']),
  })
  .superRefine((v, ctx) => {
    if (v.tipo === 'semanal' && !(v.diasPorSemana >= 1 && v.diasPorSemana <= 7))
      ctx.addIssue({ code: 'custom', path: ['diasPorSemana'], message: 'Entre 1 y 7' })
    if (v.tipo === 'familiar' && !(v.maxIntegrantes >= 2))
      ctx.addIssue({ code: 'custom', path: ['maxIntegrantes'], message: 'Al menos 2' })
    if (v.tipo === 'convenio' && !v.empresa.trim())
      ctx.addIssue({ code: 'custom', path: ['empresa'], message: 'Ingresá la empresa' })
  })

const ayudaTipo: Record<TipoPlan, string> = {
  libre: 'Entra todos los días',
  semanal: 'Cantidad de días distintos por semana',
  familiar: 'Paga el titular, vence todo el grupo junto',
  convenio: 'Precio especial con una empresa',
}

const ayudaRegla: Record<ReglaVencimiento, string> = {
  aniversario: 'Pagó el 5 → vence el 5 del mes que viene',
  mes_calendario: 'Todos pagan del 1 al día límite',
}

type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

export function PlanForm({
  plan,
  onSubmit,
  onCancel,
}: {
  plan?: Plan
  onSubmit: (p: PlanInput) => Promise<void>
  onCancel: () => void
}) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      nombre: plan?.nombre ?? '',
      descripcion: plan?.descripcion ?? '',
      precio: String(plan?.precio ?? ''),
      tipo: plan?.tipo ?? 'libre',
      diasPorSemana: String(plan?.diasPorSemana ?? 3),
      maxIntegrantes: String(plan?.maxIntegrantes ?? 4),
      empresa: plan?.empresa ?? '',
      reglaVencimiento: plan?.reglaVencimiento ?? 'aniversario',
      diaLimitePago: String(plan?.diaLimitePago ?? 10),
      prorrateo: plan?.prorrateo ?? 'mitad',
    },
  })
  const tipo = watch('tipo')
  const regla = watch('reglaVencimiento')

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={handleSubmit((v) =>
        onSubmit({
          nombre: v.nombre,
          descripcion: v.descripcion.trim(),
          precio: v.precio,
          tipo: v.tipo,
          diasPorSemana: v.diasPorSemana,
          maxIntegrantes: v.maxIntegrantes,
          empresa: v.empresa.trim(),
          reglaVencimiento: v.reglaVencimiento,
          diaLimitePago: v.diaLimitePago,
          // El prorrateo solo aplica a "mes calendario".
          prorrateo: v.reglaVencimiento === 'mes_calendario' ? v.prorrateo : 'ninguno',
          activo: plan?.activo ?? true,
        }),
      )}
    >
      <Field label="Nombre" error={errors.nombre?.message}>
        <Input {...register('nombre')} placeholder="Ej: Pase libre" autoFocus />
      </Field>
      <Field label="Precio mensual" error={errors.precio?.message}>
        <Input {...register('precio')} type="number" inputMode="numeric" min={0} />
      </Field>
      <Field label="Tipo de plan" className="sm:col-span-2">
        <Controller
          control={control}
          name="tipo"
          render={({ field }) => (
            <Select
              name={field.name}
              value={field.value}
              onValueChange={(v) => field.onChange(v as TipoPlan)}
              options={(Object.keys(etiquetaTipo) as TipoPlan[]).map((t) => ({ value: t, label: etiquetaTipo[t], hint: ayudaTipo[t] }))}
            />
          )}
        />
      </Field>
      {tipo === 'semanal' && (
        <Field label="Días por semana" error={errors.diasPorSemana?.message} hint="Días distintos de lunes a domingo." className="sm:col-span-2">
          <Input {...register('diasPorSemana')} type="number" min={1} max={7} />
        </Field>
      )}
      {tipo === 'familiar' && (
        <Field
          label="Máximo de personas"
          error={errors.maxIntegrantes?.message}
          hint="Incluye al titular. Paga el titular y vence todo el grupo junto."
          className="sm:col-span-2"
        >
          <Input {...register('maxIntegrantes')} type="number" min={2} />
        </Field>
      )}
      {tipo === 'convenio' && (
        <Field label="Empresa / institución" error={errors.empresa?.message} className="sm:col-span-2">
          <Input {...register('empresa')} placeholder="Ej: Municipalidad, OSDE, Banco…" />
        </Field>
      )}
      <Field label="Vencimiento de la cuota" className={regla === 'mes_calendario' ? '' : 'sm:col-span-2'}>
        <Controller
          control={control}
          name="reglaVencimiento"
          render={({ field }) => (
            <Select
              name={field.name}
              value={field.value}
              onValueChange={(v) => field.onChange(v as ReglaVencimiento)}
              options={(Object.keys(etiquetaRegla) as ReglaVencimiento[]).map((r) => ({
                value: r,
                label: etiquetaRegla[r],
                hint: ayudaRegla[r],
              }))}
            />
          )}
        />
      </Field>
      {regla === 'mes_calendario' && (
        <>
          <Field label="Se paga hasta el día" error={errors.diaLimitePago?.message} hint="Del mes que se está usando.">
            <Input {...register('diaLimitePago')} type="number" min={1} max={28} />
          </Field>
          <Field label="Si empieza a mitad de mes" className="sm:col-span-2">
            <Controller
              control={control}
              name="prorrateo"
              render={({ field }) => (
                <Select
                  name={field.name}
                  value={field.value}
                  onValueChange={(v) => field.onChange(v as Prorrateo)}
                  options={(Object.keys(etiquetaProrrateo) as Prorrateo[]).map((p) => ({ value: p, label: etiquetaProrrateo[p] }))}
                />
              )}
            />
          </Field>
        </>
      )}
      <Field label="Descripción (opcional)" className="sm:col-span-2">
        <Textarea {...register('descripcion')} />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : plan ? 'Guardar cambios' : 'Crear plan'}
        </Button>
      </div>
    </form>
  )
}
