import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { PasswordInput } from '@/components/PasswordInput'
import { useAuth } from '@/lib/auth'
import { ApiError } from '@/api'
import { useToast } from '@/components/Toast'
import { AuthLayout } from '@/components/AuthLayout'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/app'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)
    try {
      await login({ email: email.trim(), password })
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 422 || err.status === 401) {
          setErrors({ form: 'E-mail ou mot de passe incorrect.' })
        } else if (err.status === 429) {
          setErrors({ form: err.message })
        } else {
          toast('error', err.message)
        }
      } else {
        toast('error', 'Connexion impossible. Réessayez.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      illustration="/illustrations/onb-2.svg"
      title="Vos missions, en toute confiance."
      subtitle="Paiement séquestré, preuves photo datées, code de remise : chaque étape est vérifiée avant le versement."
    >
      <Card className="w-full p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-nuit-900 font-display text-xl font-bold text-soleil-400">R</div>
          <div>
            <h1 className="font-display text-2xl font-bold text-encre-900">Connexion</h1>
            <p className="text-sm text-encre-600">Retrouvez vos missions en toute confiance.</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {errors.form && (
            <p role="alert" className="rounded-xl bg-argile-50 px-4 py-3 text-sm font-semibold text-argile-600">
              {errors.form}
            </p>
          )}
          <Input
            label="E-mail"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
            error={errors.email}
          />
          <PasswordInput
            label="Mot de passe"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            error={errors.password}
          />
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Se connecter
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-encre-600">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="font-bold text-nuit-900 underline underline-offset-2">
            Créer un compte
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-encre-400">
          Mode démo : utilisez <strong>afi@example.com</strong> ou <strong>kossi@example.com</strong> (mot de passe libre).
        </p>
      </Card>
    </AuthLayout>
  )
}
