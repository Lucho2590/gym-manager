import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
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
        <Select {...register('tipo')}>
          {(Object.keys(etiquetaTipo) as TipoPlan[]).map((t) => (
            <option key={t} value={t}>
              {etiquetaTipo[t]}
            </option>
          ))}
        </Select>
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
        <Select {...register('reglaVencimiento')}>
          {(Object.keys(etiquetaRegla) as ReglaVencimiento[]).map((r) => (
            <option key={r} value={r}>
              {etiquetaRegla[r]}
            </option>
          ))}
        </Select>
      </Field>
      {regla === 'mes_calendario' && (
        <>
          <Field label="Se paga hasta el día" error={errors.diaLimitePago?.message} hint="Del mes que se está usando.">
            <Input {...register('diaLimitePago')} type="number" min={1} max={28} />
          </Field>
          <Field label="Si empieza a mitad de mes" className="sm:col-span-2">
            <Select {...register('prorrateo')}>
              {(Object.keys(etiquetaProrrateo) as Prorrateo[]).map((p) => (
                <option key={p} value={p}>
                  {etiquetaProrrateo[p]}
                </option>
              ))}
            </Select>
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
