import { Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/button'
import { Card, CardHeader } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { guardarConfig, useConfig } from '@/data/config'
import type { ConfigGeneral } from '@/types'

export function Configuracion() {
  const { data, loading } = useConfig()
  const [form, setForm] = useState<ConfigGeneral>(data)
  const [nuevoMedio, setNuevoMedio] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!loading) setForm(data)
  }, [loading, data])

  const set = <K extends keyof ConfigGeneral>(k: K, v: ConfigGeneral[K]) => setForm((f) => ({ ...f, [k]: v }))

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (form.mediosPago.length === 0) return toast.error('Dejá al menos un medio de pago')
    setGuardando(true)
    try {
      await guardarConfig({
        ...form,
        nombreGimnasio: form.nombreGimnasio.trim() || 'Mi Gimnasio',
        avisoDiasAntes: Math.max(0, Math.round(form.avisoDiasAntes)),
        diasGracia: Math.max(0, Math.round(form.diasGracia)),
      })
      toast.success('Configuración guardada')
    } catch {
      toast.error('No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader title="Configuración" />
      <form onSubmit={guardar} className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="General" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Nombre del gimnasio" className="sm:col-span-2" hint="Se usa en el menú, el molino y los mensajes de WhatsApp.">
              <Input value={form.nombreGimnasio} onChange={(e) => set('nombreGimnasio', e.target.value)} />
            </Field>
            <Field label="Avisar con anticipación (días)" hint="Desde cuándo una cuota aparece como “por vencer”.">
              <Input type="number" min={0} value={form.avisoDiasAntes} onChange={(e) => set('avisoDiasAntes', Number(e.target.value))} />
            </Field>
            <Field label="Días de gracia" hint="Días después del vencimiento en que el molino todavía deja pasar.">
              <Input type="number" min={0} value={form.diasGracia} onChange={(e) => set('diasGracia', Number(e.target.value))} />
            </Field>
          </div>
        </Card>
        <Card>
          <CardHeader title="Medios de pago" />
          <div className="flex flex-col gap-3 p-5">
            <div className="flex flex-wrap gap-2">
              {form.mediosPago.map((m) => (
                <span key={m} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-1 pl-3 pr-1 text-sm">
                  {m}
                  <button
                    type="button"
                    className="rounded-full p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                    onClick={() => set('mediosPago', form.mediosPago.filter((x) => x !== m))}
                    aria-label={`Quitar ${m}`}
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input placeholder="Agregar medio de pago" value={nuevoMedio} onChange={(e) => setNuevoMedio(e.target.value)} />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const m = nuevoMedio.trim()
                  if (m && !form.mediosPago.includes(m)) set('mediosPago', [...form.mediosPago, m])
                  setNuevoMedio('')
                }}
              >
                <Plus /> Agregar
              </Button>
            </div>
          </div>
        </Card>
        <div>
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar configuración'}
          </Button>
        </div>
      </form>
    </>
  )
}
