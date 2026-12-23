import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'
import { Dumbbell } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '@/auth/AuthProvider'
import { PantallaCarga } from '@/auth/RequireAdmin'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { auth } from '@/lib/firebase'

export function Login() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (loading) return <PantallaCarga />
  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />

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
      <form onSubmit={entrar} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Dumbbell className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Gestión del gimnasio</h1>
            <p className="text-sm text-zinc-500">Ingresá con tu cuenta de recepción</p>
          </div>
        </div>
        <div className="flex flex-col gap-4">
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
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" size="lg" disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </Button>
          <button type="button" onClick={recuperar} className="text-sm text-zinc-500 hover:text-zinc-800">
            Olvidé mi contraseña
          </button>
        </div>
      </form>
    </div>
  )
}
