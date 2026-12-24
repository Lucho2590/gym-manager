import { CreditCard, Dumbbell, LayoutDashboard, ListChecks, LogOut, MapPin, Menu, Settings, UserCog, Users, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '@/auth/AuthProvider'
import { useClientesConEstado } from '@/data/estado'
import { useRoles } from '@/data/staff'
import { nombreCompleto } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/Avatar'

const links = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/pagos', label: 'Pagos', icon: CreditCard },
  { to: '/accesos', label: 'Accesos', icon: ListChecks },
  { to: '/sucursales', label: 'Sucursales y molinos', icon: MapPin },
  { to: '/planes', label: 'Planes', icon: Dumbbell },
  { to: '/staff', label: 'Staff', icon: UserCog },
  { to: '/configuracion', label: 'Configuración', icon: Settings },
]

export function AppLayout() {
  const { user, miembro, salir } = useAuth()
  const { data: roles } = useRoles()
  const rol = roles.find((r) => r.id === miembro?.rolId)?.nombre
  const { data: clientes, config, loading } = useClientesConEstado()
  const vencidos = clientes.filter((c) => c.activo && !c.titularId && c.estado === 'vencida').length
  const [abierto, setAbierto] = useState(false)

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setAbierto(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white',
            )
          }
        >
          <Icon className="size-4" />
          <span className="flex-1">{label}</span>
          {to === '/clientes' && vencidos > 0 && (
            <span className="rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white" title="Cuotas vencidas">
              {vencidos}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="flex h-full">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex w-64 flex-col gap-6 bg-zinc-900 p-4 transition-transform lg:static lg:translate-x-0',
          abierto ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-2 pt-2">
          <div className="flex items-center gap-2 text-white">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand-600">
              <Dumbbell className="size-4" />
            </div>
            <span className="font-semibold">{loading ? '' : config.nombreGimnasio}</span>
          </div>
          <button className="text-zinc-400 lg:hidden" onClick={() => setAbierto(false)} aria-label="Cerrar menú">
            <X className="size-5" />
          </button>
        </div>
        {nav}
        <div className="border-t border-white/10 pt-4">
          {miembro ? (
            <div className="flex items-center gap-3 px-2">
              <Avatar miembro={miembro} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{nombreCompleto(miembro)}</p>
                <p className="truncate text-xs text-zinc-500">{rol ?? user?.email}</p>
              </div>
            </div>
          ) : (
            <p className="truncate px-2 text-xs text-zinc-500">{user?.email}</p>
          )}
          <button
            onClick={salir}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-4" /> Cerrar sesión
          </button>
        </div>
      </aside>
      {abierto && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setAbierto(false)} />}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setAbierto(true)} aria-label="Abrir menú">
            <Menu className="size-5" />
          </button>
          <span className="font-semibold">{config.nombreGimnasio}</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
