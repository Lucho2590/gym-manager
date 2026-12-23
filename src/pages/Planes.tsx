import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/AppLayout'
import { PlanForm } from '@/components/PlanForm'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { useClientes } from '@/data/clientes'
import { actualizarPlan, cargarPlanesEjemplo, crearPlan, setPlanActivo, usePlanes } from '@/data/planes'
import { resumenPlan, resumenVencimiento } from '@/lib/etiquetas'
import { formatPesos } from '@/lib/format'
import type { Plan } from '@/types'

export function Planes() {
  const { data: planes, loading } = usePlanes()
  const { data: clientes } = useClientes()
  const [editando, setEditando] = useState<Plan | 'nuevo' | null>(null)

  const cantidad = (id: string) => clientes.filter((c) => c.planId === id && c.activo).length

  return (
    <>
      <PageHeader
        title="Planes"
        description="Qué ofrece el gimnasio, cuánto cuesta y cómo vence cada cuota."
        actions={
          <Button onClick={() => setEditando('nuevo')}>
            <Plus /> Nuevo plan
          </Button>
        }
      />
      {loading && <p className="text-zinc-500">Cargando…</p>}
      {!loading && planes.length === 0 && (
        <Card className="flex flex-col items-center gap-4 p-10 text-center text-zinc-500">
          <p>Todavía no hay planes. Creá el primero o cargá los de ejemplo y editalos.</p>
          <Button
            variant="outline"
            onClick={async () => {
              await cargarPlanesEjemplo()
              toast.success('Cargamos 4 planes de ejemplo. Revisá precios y nombres.')
            }}
          >
            Cargar planes de ejemplo
          </Button>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {planes.map((p) => (
          <Card key={p.id} className={`flex flex-col p-5 ${p.activo ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{p.nombre}</h3>
                <p className="text-sm text-zinc-500">{resumenPlan(p)}</p>
              </div>
              {!p.activo && <Badge>Inactivo</Badge>}
            </div>
            <p className="mt-4 text-2xl font-semibold tracking-tight">{formatPesos(p.precio)}</p>
            <p className="text-xs text-zinc-500">por mes</p>
            <p className="mt-3 text-sm text-zinc-600">{resumenVencimiento(p)}</p>
            {p.descripcion && <p className="mt-2 text-sm text-zinc-500">{p.descripcion}</p>}
            <div className="mt-auto flex items-center justify-between pt-5">
              <span className="text-sm text-zinc-500">{cantidad(p.id)} clientes</span>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await setPlanActivo(p.id, !p.activo)
                    toast.success(p.activo ? 'Plan desactivado: no se ofrece a clientes nuevos' : 'Plan activado')
                  }}
                >
                  {p.activo ? 'Desactivar' : 'Activar'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditando(p)}>
                  <Pencil /> Editar
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Dialog
        open={!!editando}
        onOpenChange={(o) => !o && setEditando(null)}
        title={editando === 'nuevo' ? 'Nuevo plan' : 'Editar plan'}
        description={
          editando && editando !== 'nuevo'
            ? 'Los cambios de precio se aplican a los próximos pagos. Los pagos ya registrados no cambian.'
            : undefined
        }
      >
        {editando && (
          <PlanForm
            plan={editando === 'nuevo' ? undefined : editando}
            onCancel={() => setEditando(null)}
            onSubmit={async (input) => {
              if (editando === 'nuevo') await crearPlan(input)
              else await actualizarPlan(editando.id, input)
              toast.success('Plan guardado')
              setEditando(null)
            }}
          />
        )}
      </Dialog>
    </>
  )
}
