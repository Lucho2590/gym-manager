import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { CheckCircle2, Delete, Dumbbell, MapPin, Maximize, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ingresosDesde, registrarAcceso } from '@/data/accesos'
import { buscarPorDni } from '@/data/clientes'
import { useConfig } from '@/data/config'
import { usePlanes } from '@/data/planes'
import { urlKiosco, useSucursal, useSucursales } from '@/data/sucursales'
import { evaluarAcceso, inicioSemana, type EvaluacionAcceso } from '@/lib/acceso'
import { DNI_MAX_DIGITOS, formatDni } from '@/lib/documentos'
import { nombreCompleto } from '@/lib/format'
import { crearMolino } from '@/lib/molino'
import { cn } from '@/lib/utils'

const MAX_DIGITOS = DNI_MAX_DIGITOS
const MS_PERMITIDO = 3500
const MS_DENEGADO = 5000

type Fase = { tipo: 'ingreso' } | { tipo: 'verificando' } | { tipo: 'resultado'; r: EvaluacionAcceso } | { tipo: 'error' }

function Reloj() {
  const [ahora, setAhora] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="text-right">
      <p className="text-4xl font-semibold tabular-nums">{format(ahora, 'HH:mm')}</p>
      <p className="text-sm text-zinc-400 first-letter:uppercase">{format(ahora, "EEEE d 'de' MMMM", { locale: es })}</p>
    </div>
  )
}

export function Kiosco() {
  const { sucursalId } = useParams()
  const { data: sucursal, loading: cargandoSucursal } = useSucursal(sucursalId)
  const { data: config, loading: cargandoConfig } = useConfig()
  const { data: planes } = usePlanes()
  const molino = useMemo(crearMolino, [])
  const [dni, setDni] = useState('')
  const [fase, setFase] = useState<Fase>({ tipo: 'ingreso' })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const reiniciar = useCallback(() => {
    clearTimeout(timer.current)
    setDni('')
    setFase({ tipo: 'ingreso' })
  }, [])

  const verificar = useCallback(
    async (valor: string) => {
      if (valor.length < 6) return
      setFase({ tipo: 'verificando' })
      try {
        const hoy = new Date()
        const cliente = await buscarPorDni(valor)
        const plan = cliente ? (planes.find((p) => p.id === cliente.planId) ?? null) : null
        const ingresos =
          cliente && plan?.tipo === 'semanal' ? await ingresosDesde(cliente.id, inicioSemana(hoy)) : []
        if (!sucursal) throw new Error('Kiosco sin sucursal')
        const r = evaluarAcceso(cliente, plan, ingresos, hoy, config, sucursal)
        // Los DNI que no son de ningún cliente no se guardan: no aportan nada al historial.
        if (cliente) {
          await registrarAcceso({
            sucursalId: sucursal.id,
            sucursalNombre: sucursal.nombre,
            dni: valor,
            clienteId: cliente.id,
            clienteNombre: nombreCompleto(cliente),
            permitido: r.permitido,
            motivo: r.motivo,
          })
        }
        if (r.permitido) void molino.abrir()
        else void molino.rechazar?.()
        setFase({ tipo: 'resultado', r })
        timer.current = setTimeout(reiniciar, r.permitido ? MS_PERMITIDO : MS_DENEGADO)
      } catch (err) {
        console.error(err)
        void molino.rechazar?.()
        setFase({ tipo: 'error' })
        timer.current = setTimeout(reiniciar, MS_DENEGADO)
      }
    },
    [planes, config, molino, reiniciar, sucursal],
  )

  const tecla = useCallback(
    (k: string) => {
      if (fase.tipo === 'verificando') return
      if (fase.tipo !== 'ingreso') {
        // Si hay un resultado en pantalla y tocan un número, empezamos un DNI nuevo.
        if (/^\d$/.test(k)) {
          reiniciar()
          setDni(k)
        }
        return
      }
      if (/^\d$/.test(k)) setDni((d) => (d.length < MAX_DIGITOS ? d + k : d))
      else if (k === 'Backspace') setDni((d) => d.slice(0, -1))
      else if (k === 'Escape' || k === 'Delete') setDni('')
      else if (k === 'Enter') void verificar(dni)
    },
    [fase.tipo, dni, verificar, reiniciar],
  )

  // Teclado numérico USB (o cualquier teclado): funciona como un teclado común.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (/^\d$/.test(e.key) || ['Backspace', 'Enter', 'Escape', 'Delete'].includes(e.key)) {
        e.preventDefault()
        tecla(e.key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tecla])

  useEffect(() => () => clearTimeout(timer.current), [])

  const pantallaCompleta = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen()
  }

  const resultado = fase.tipo === 'resultado' ? fase.r : null

  if (cargandoSucursal) return <div className="h-full bg-zinc-950" />
  if (!sucursal || !sucursal.activo) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-zinc-950 p-6 text-center text-white">
        <XCircle className="size-16 text-red-400" />
        <p className="text-3xl font-semibold">{sucursal ? 'Esta sucursal está desactivada' : 'Sucursal no encontrada'}</p>
        <Link to="/acceso" className="text-lg text-zinc-400 underline hover:text-white">
          Elegir otra sucursal
        </Link>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex h-full select-none flex-col text-white transition-colors duration-300',
        resultado ? (resultado.permitido ? 'bg-emerald-700' : 'bg-red-700') : fase.tipo === 'error' ? 'bg-zinc-700' : 'bg-zinc-950',
      )}
    >
      <header className="flex items-center justify-between p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-white/10">
            <Dumbbell className="size-6" />
          </div>
          <div>
            <p className="text-2xl font-semibold leading-tight">{cargandoConfig ? '' : config.nombreGimnasio}</p>
            <p className="flex items-center gap-1 text-sm text-zinc-400">
              <MapPin className="size-3.5" /> {sucursal.nombre}
            </p>
          </div>
        </div>
        <Reloj />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
        {resultado ? (
          <div className="flex max-w-3xl flex-col items-center text-center">
            {resultado.permitido ? <CheckCircle2 className="size-32" /> : <XCircle className="size-32" />}
            <p className="mt-6 text-5xl font-bold leading-tight">{resultado.permitido ? resultado.mensaje : 'Acceso denegado'}</p>
            {!resultado.permitido && <p className="mt-4 text-3xl">{resultado.mensaje}</p>}
            {resultado.aviso && (
              <p className="mt-6 rounded-2xl bg-black/20 px-6 py-3 text-2xl font-medium">{resultado.aviso}</p>
            )}
          </div>
        ) : fase.tipo === 'error' ? (
          <div className="text-center">
            <XCircle className="mx-auto size-24" />
            <p className="mt-6 text-4xl font-bold">No pudimos verificar</p>
            <p className="mt-3 text-2xl text-zinc-300">Revisá la conexión a internet o avisá en recepción.</p>
          </div>
        ) : (
          <>
            <p className="text-3xl text-zinc-300">Ingresá tu DNI y presioná Enter</p>
            <div
              className={cn(
                'flex h-28 min-w-[22rem] items-center justify-center rounded-3xl border-2 px-10 text-7xl font-semibold tracking-[0.2em] tabular-nums',
                fase.tipo === 'verificando' ? 'animate-pulse border-white/40' : 'border-white/20',
              )}
            >
              {formatDni(dni) || <span className="text-white/20">— — —</span>}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
                <TeclaKiosco key={n} onClick={() => tecla(n)}>
                  {n}
                </TeclaKiosco>
              ))}
              <TeclaKiosco onClick={() => tecla('Backspace')} aria-label="Borrar" className="bg-white/5">
                <Delete className="size-8" />
              </TeclaKiosco>
              <TeclaKiosco onClick={() => tecla('0')}>0</TeclaKiosco>
              <TeclaKiosco
                onClick={() => tecla('Enter')}
                className="bg-emerald-600 text-2xl hover:bg-emerald-500 active:bg-emerald-700"
                disabled={dni.length < 6}
              >
                Entrar
              </TeclaKiosco>
            </div>
          </>
        )}
      </main>

      <footer className="flex items-center justify-between p-4 text-sm text-white/30">
        <Link to="/" className="hover:text-white/70">
          Panel
        </Link>
        <button onClick={pantallaCompleta} className="flex items-center gap-1 hover:text-white/70">
          <Maximize className="size-4" /> Pantalla completa
        </button>
      </footer>
    </div>
  )
}

function TeclaKiosco({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        'flex size-24 items-center justify-center rounded-2xl bg-white/10 text-4xl font-semibold transition-colors hover:bg-white/20 active:bg-white/30 disabled:opacity-30',
        className,
      )}
      {...props}
    />
  )
}

/** /acceso sin sucursal: elegir en qué molino se va a usar esta pantalla. */
export function KioscoSelector() {
  const { data: sucursales, loading } = useSucursales()
  const { data: config } = useConfig()
  const activas = sucursales.filter((s) => s.activo)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 bg-zinc-950 p-6 text-white">
      <div className="text-center">
        <p className="text-3xl font-semibold">{config.nombreGimnasio}</p>
        <p className="mt-2 text-lg text-zinc-400">¿De qué sucursal es este molino?</p>
      </div>
      {loading ? null : activas.length === 0 ? (
        <p className="text-zinc-400">
          No hay sucursales activas.{' '}
          <Link to="/sucursales" className="underline">
            Crear una
          </Link>
        </p>
      ) : (
        <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
          {activas.map((s) => (
            <Link
              key={s.id}
              to={urlKiosco(s.id)}
              className="flex items-center gap-4 rounded-2xl bg-white/10 p-6 transition-colors hover:bg-white/20"
            >
              <MapPin className="size-8 shrink-0" />
              <div>
                <p className="text-2xl font-semibold">{s.nombre}</p>
                {s.direccion && <p className="text-zinc-400">{s.direccion}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
      <Link to="/sucursales" className="text-sm text-white/30 hover:text-white/70">
        Volver al panel
      </Link>
    </div>
  )
}
