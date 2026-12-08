import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { PasswordInput } from '@/components/PasswordInput'
import { useAuth } from '@/lib/auth'
import { ApiError } from '@/api'
import { useToast } from '@/components/Toast'
import { AuthLayout } from '@/components/AuthLayout'
import { UserRound, Wrench } from 'lucide-react'

/** Inscription : choix du rôle Client ou Intervenant. */
export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [role, setRole] = useState<'client' | 'provider'>('client')
  const [form, setForm] = useState({ pseudo: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.password.length < 8) errs.password = '8 caractères minimum.'
    if (form.password !== form.confirm) errs.confirm = 'Les mots de passe diffèrent.'
    if (!form.phone.trim()) errs.phone = 'Numéro requis (utilisé pour la vérification, jamais affiché).'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    try {
      await register({
        pseudo: form.pseudo.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role,
      })
      toast('success', role === 'provider' ? 'Compte créé — en attente de validation.' : 'Bienvenue sur Relais Diaspora !')
      navigate(role === 'provider' ? '/app/intervenant/demandes' : '/app')
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors(Object.fromEntries(Object.entries(err.fieldErrors).map(([k, v]) => [k, v[0] ?? 'Invalide'])))
      } else {
        toast('error', err instanceof Error ? err.message : 'Inscription impossible.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      illustration="/illustrations/onb-1.svg"
      title="Rejoignez la diaspora en toute confiance."
      subtitle="Courses, services à domicile, garde de maison, suivi de chantier : des missions vérifiées, payées en sécurité."
    >
      <Card className="w-full p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-encre-900">Créer un compte</h1>
        <p className="mt-1 text-sm text-encre-600">Rejoignez la diaspora en toute confiance.</p>

        <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Choisir votre rôle">
          {(
            [
              { id: 'client', label: 'Client', desc: 'Je confie des missions', icon: UserRound },
              { id: 'provider', label: 'Intervenant', desc: 'J’effectue des missions', icon: Wrench },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              aria-pressed={role === r.id}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border px-3 py-4 text-center transition-colors ${
                role === r.id
                  ? 'border-nuit-900 bg-nuit-50 ring-2 ring-nuit-900/10'
                  : 'border-sable-200 bg-white hover:border-nuit-900/30'
              }`}
            >
              <r.icon className={`h-6 w-6 ${role === r.id ? 'text-nuit-900' : 'text-encre-400'}`} aria-hidden="true" />
              <span className="text-sm font-bold text-encre-900">{r.label}</span>
              <span className="text-[11px] text-encre-400">{r.desc}</span>
            </button>
          ))}
        </div>

        {role === 'provider' && (
          <p className="mt-3 rounded-xl bg-soleil-300/30 px-4 py-3 text-xs font-semibold text-nuit-950">
            Votre compte sera <strong>validé par l’équipe Relais</strong> avant la première mission. Une pièce justificative vous sera demandée.
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <Input label="Pseudonyme" required value={form.pseudo} onChange={set('pseudo')} placeholder="Ex. Afi_M" error={errors.pseudo} autoComplete="nickname" />
          <Input label="E-mail" type="email" required value={form.email} onChange={set('email')} placeholder="vous@exemple.com" error={errors.email} autoComplete="email" />
          <Input label="Téléphone" type="tel" required value={form.phone} onChange={set('phone')} placeholder="Ex. 90 00 00 00" error={errors.phone} autoComplete="tel" hint="Jamais affiché aux autres utilisateurs." />
          <PasswordInput label="Mot de passe" required value={form.password} onChange={set('password')} placeholder="8 caractères minimum" error={errors.password} autoComplete="new-password" />
          <PasswordInput label="Confirmer le mot de passe" required value={form.confirm} onChange={set('confirm')} placeholder="••••••••" error={errors.confirm} autoComplete="new-password" />
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            {role === 'provider' ? 'Créer mon compte intervenant' : 'Créer mon compte'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-encre-600">
          Déjà inscrit ?{' '}
          <Link to="/connexion" className="font-bold text-nuit-900 underline underline-offset-2">Se connecter</Link>
        </p>
      </Card>
    </AuthLayout>
  )
}
