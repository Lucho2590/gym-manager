import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { ChevronDown, Dumbbell } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/auth/AuthProvider'
import { PantallaCarga } from '@/auth/RequireStaff'
import { GoogleButton } from '@/components/GoogleButton'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { auth } from '@/lib/firebase'

const mensajeError = (e: unknown) => {
  const code = (e as { code?: string })?.code ?? ''
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return ''
  if (code === 'auth/popup-blocked') return 'El navegador bloqueó la ventana de Google. Permití las ventanas emergentes y probá de nuevo.'
  if (code === 'auth/admin-restricted-operation') return 'Tu cuenta no está habilitada. Pedile una invitación al dueño del gimnasio.'
  return 'No pudimos iniciar sesión. Probá de nuevo.'
}

export function Login() {
  const { estado, entrarConGoogle } = useAuth()
  const location = useLocation()
  const [conEmail, setConEmail] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (estado === 'cargando') return <PantallaCarga />
  if (estado !== 'sin_sesion') return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />

  async function google() {
    setError('')
    setEnviando(true)
    try {
      await entrarConGoogle()
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setEnviando(false)
    }
  }

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setError('')
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch {
      setError('Email o contraseña incorrectos.')
    } finally {
      setEnviando(false)
    }
  }

  async function recuperar() {
    if (!email.trim()) return setError('Escribí tu email para recuperar la contraseña.')
    try {
      await sendPasswordResetEmail(auth, email.trim())
      toast.success('Te mandamos un email para restablecer la contraseña.')
    } catch {
      setError('No pudimos enviar el email. Revisá la dirección.')
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-zinc-900 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Dumbbell className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Gestión del gimnasio</h1>
            <p className="text-sm text-zinc-500">Ingresá con tu cuenta del equipo</p>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <GoogleButton onClick={google} disabled={enviando} className="w-full" />
          {error && <p className="text-center text-sm text-red-600">{error}</p>}
          <button
            type="button"
            className="flex items-center justify-center gap-1 text-sm text-zinc-500 hover:text-zinc-800"
            onClick={() => setConEmail((v) => !v)}
          >
            Entrar con email y contraseña <ChevronDown className={`size-4 transition-transform ${conEmail ? 'rotate-180' : ''}`} />
          </button>
          {conEmail && (
            <form onSubmit={entrar} className="flex flex-col gap-4 border-t border-zinc-100 pt-4">
              <Field label="Email">
                <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </Field>
              <Field label="Contraseña">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>
              <Button type="submit" disabled={enviando}>
                {enviando ? 'Ingresando…' : 'Ingresar'}
              </Button>
              <button type="button" onClick={recuperar} className="text-sm text-zinc-500 hover:text-zinc-800">
                Olvidé mi contraseña
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
