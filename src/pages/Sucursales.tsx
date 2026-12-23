import { endOfDay, startOfDay } from 'date-fns'
import { Copy, DoorOpen, ExternalLink, Loader2, MapPin, Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/AppLayout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { useAccesos } from '@/data/accesos'
import { useClientes } from '@/data/clientes'
import { actualizarSucursal, crearSucursal, esLinkGoogleMaps, urlKiosco, useSucursales } from '@/data/sucursales'
import { direccionDeCoordenadas, esLinkCorto, extraerCoordenadas } from '@/lib/maps'
import type { Sucursal } from '@/types'

function SucursalForm({ sucursal, onDone }: { sucursal?: Sucursal; onDone: () => void }) {
  const [nombre, setNombre] = useState(sucursal?.nombre ?? '')
  const [direccion, setDireccion] = useState(sucursal?.direccion ?? '')
  const [mapsUrl, setMapsUrl] = useState(sucursal?.mapsUrl ?? '')
  const [errorMaps, setErrorMaps] = useState('')
  const [guardando, setGuardando] = useState(false)
  const busqueda = useDireccionDesdeLink(mapsUrl)

  // Se completa sola si está vacía, o si es la misma calle pero sin la altura (la del link es más completa).
  useEffect(() => {
    if (busqueda.estado !== 'ok') return
    const actual = direccion.trim()
    if (!actual || normalizar(actual) === normalizar(sinAltura(busqueda.direccion))) setDireccion(busqueda.direccion)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda])
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!nombre.trim()) return
        const link = mapsUrl.trim()
        if (link && !esLinkGoogleMaps(link)) {
          setErrorMaps('Pegá un link de Google Maps (por ejemplo https://maps.app.goo.gl/…)')
          return
        }
        setGuardando(true)
        try {
          const datos = { nombre: nombre.trim(), direccion: direccion.trim(), mapsUrl: link }
          if (sucursal) await actualizarSucursal(sucursal.id, datos)
          else await crearSucursal({ ...datos, activo: true })
          toast.success('Sucursal guardada')
          onDone()
        } catch {
          toast.error('No se pudo guardar')
        } finally {
          setGuardando(false)
        }
      }}
    >
      <Field label="Nombre">
        <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Centro, Puerto, Güemes" autoFocus required />
      </Field>
      <Field
        label="Link de Google Maps (opcional)"
        error={errorMaps}
        hint="Buscá la sucursal en Google Maps y copiá el link de la barra del navegador. La dirección se completa sola."
      >
        <Input
          type="url"
          inputMode="url"
          value={mapsUrl}
          onChange={(e) => {
            setMapsUrl(e.target.value)
            setErrorMaps('')
          }}
          placeholder="https://www.google.com/maps/place/…"
        />
      </Field>
      <Field label="Dirección (opcional)">
        <Input value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Calle y número, ciudad" />
        <EstadoBusqueda busqueda={busqueda} direccion={direccion} onUsar={setDireccion} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : sucursal ? 'Guardar cambios' : 'Crear sucursal'}
        </Button>
      </div>
    </form>
  )
}

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
/** "Avenida X 2636, Mar del Plata" → "Avenida X, Mar del Plata" */
const sinAltura = (d: string) => d.replace(/\s+\d+[a-zA-Z]?(?=,|$)/, '')

type Busqueda =
  | { estado: 'nada' }
  | { estado: 'buscando' }
  | { estado: 'ok'; direccion: string }
  | { estado: 'corto' }
  | { estado: 'sin_datos' }
  | { estado: 'error' }

/** Busca la dirección del link de Google Maps (con una pausa, para no consultar mientras se escribe). */
function useDireccionDesdeLink(link: string): Busqueda {
  const [busqueda, setBusqueda] = useState<Busqueda>({ estado: 'nada' })
  useEffect(() => {
    const valor = link.trim()
    if (!valor || !esLinkGoogleMaps(valor)) return setBusqueda({ estado: 'nada' })
    if (esLinkCorto(valor)) return setBusqueda({ estado: 'corto' })
    const coords = extraerCoordenadas(valor)
    if (!coords) return setBusqueda({ estado: 'sin_datos' })
    const ctrl = new AbortController()
    setBusqueda({ estado: 'buscando' })
    const t = setTimeout(() => {
      direccionDeCoordenadas(coords, ctrl.signal)
        .then((d) => setBusqueda(d ? { estado: 'ok', direccion: d } : { estado: 'sin_datos' }))
        .catch((e) => !ctrl.signal.aborted && (console.error(e), setBusqueda({ estado: 'error' })))
    }, 400)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [link])
  return busqueda
}

function EstadoBusqueda({ busqueda, direccion, onUsar }: { busqueda: Busqueda; direccion: string; onUsar: (d: string) => void }) {
  const base = 'text-xs'
  switch (busqueda.estado) {
    case 'buscando':
      return (
        <p className={`${base} flex items-center gap-1 text-zinc-500`}>
          <Loader2 className="size-3 animate-spin" /> Buscando la dirección del link…
        </p>
      )
    case 'ok':
      return busqueda.direccion === direccion.trim() ? (
        <p className={`${base} text-brand-700`}>Tomada del link de Google Maps. Revisá que tenga la altura de la calle.</p>
      ) : (
        <p className={`${base} text-zinc-500`}>
          Según el link: <b>{busqueda.direccion}</b>.{' '}
          <button type="button" className="font-medium text-brand-700 underline" onClick={() => onUsar(busqueda.direccion)}>
            Usar esta
          </button>
        </p>
      )
    case 'corto':
      return (
        <p className={`${base} text-amber-700`}>
          Los links cortos (maps.app.goo.gl) no traen la dirección. Abrilo y copiá el link de la barra del navegador, o escribila
          a mano.
        </p>
      )
    case 'sin_datos':
      return <p className={`${base} text-amber-700`}>No pudimos sacar la dirección de ese link. Escribila a mano.</p>
    case 'error':
      return <p className={`${base} text-amber-700`}>No pudimos buscar la dirección (¿sin internet?). Escribila a mano.</p>
    default:
      return null
  }
}

export function Sucursales() {
  const { data: sucursales, loading } = useSucursales()
  const { data: clientes } = useClientes()
  const [hoy] = useState(() => ({ desde: startOfDay(new Date()), hasta: endOfDay(new Date()) }))
  const { data: accesosHoy } = useAccesos(hoy.desde, hoy.hasta)
  const [editando, setEditando] = useState<Sucursal | 'nueva' | null>(null)

  const habilitados = (id: string) => clientes.filter((c) => c.activo && c.sucursalIds.includes(id)).length
  const ingresosHoy = (id: string) => accesosHoy.filter((a) => a.sucursalId === id && a.resultado === 'permitido').length

  return (
    <>
      <PageHeader
        title="Sucursales"
        description="Cada sucursal tiene su propio molino. Abrí su kiosco en la PC que está al lado del molino."
        actions={
          <Button onClick={() => setEditando('nueva')}>
            <Plus /> Nueva sucursal
          </Button>
        }
      />
      {loading && <p className="text-zinc-500">Cargando…</p>}
      {!loading && sucursales.length === 0 && (
        <Card className="flex flex-col items-center gap-4 p-10 text-center text-zinc-500">
          <MapPin className="size-8 text-zinc-300" />
          <p>Todavía no hay sucursales. Creá la primera para poder dar de alta clientes y usar el molino.</p>
          <Button onClick={() => setEditando('nueva')}>
            <Plus /> Crear sucursal
          </Button>
        </Card>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sucursales.map((s) => (
          <Card key={s.id} className={`flex flex-col p-5 ${s.activo ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <MapPin className="size-5" />
                </div>
                <div>
                  <h3 className="font-semibold">{s.nombre}</h3>
                  <p className="text-sm text-zinc-500">{s.direccion || 'Sin dirección'}</p>
                  {s.mapsUrl && (
                    <a
                      href={s.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
                    >
                      Ver en Google Maps <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </div>
              </div>
              {!s.activo && <Badge>Inactiva</Badge>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-zinc-50 p-3">
                <p className="text-zinc-500">Clientes habilitados</p>
                <p className="text-xl font-semibold">{habilitados(s.id)}</p>
              </div>
              <div className="rounded-lg bg-zinc-50 p-3">
                <p className="text-zinc-500">Ingresos hoy</p>
                <p className="text-xl font-semibold">{ingresosHoy(s.id)}</p>
              </div>
            </div>
            {s.activo && (
              <div className="mt-4 flex gap-2">
                <Button asChild className="flex-1">
                  <a href={urlKiosco(s.id)} target="_blank" rel="noreferrer">
                    <DoorOpen /> Abrir kiosco
                  </a>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  title="Copiar link del kiosco"
                  onClick={async () => {
                    await navigator.clipboard.writeText(window.location.origin + urlKiosco(s.id))
                    toast.success('Link copiado. Abrilo en la PC del molino de esta sucursal.')
                  }}
                >
                  <Copy />
                </Button>
              </div>
            )}
            <div className="mt-3 flex justify-end gap-1 border-t border-zinc-100 pt-3">
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await actualizarSucursal(s.id, { activo: !s.activo })
                  toast.success(s.activo ? 'Sucursal desactivada: su molino deja de funcionar' : 'Sucursal activada')
                }}
              >
                {s.activo ? 'Desactivar' : 'Activar'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditando(s)}>
                <Pencil /> Editar
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Dialog
        open={!!editando}
        onOpenChange={(o) => !o && setEditando(null)}
        title={editando === 'nueva' ? 'Nueva sucursal' : 'Editar sucursal'}
      >
        {editando && <SucursalForm sucursal={editando === 'nueva' ? undefined : editando} onDone={() => setEditando(null)} />}
      </Dialog>
    </>
  )
}
