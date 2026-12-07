import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { useAuth } from '@/lib/auth'
import { apiService } from '@/api'
import { useToast } from '@/components/Toast'
import { AuthLayout } from '@/components/AuthLayout'
import { ShieldCheck } from 'lucide-react'

/** Vérification OTP simulée (6 chiffres — backend : /auth/otp/verify). */
export default function OtpPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await apiService.verifyOtp(otp)
      toast('success', 'Identité vérifiée !')
      navigate('/app', { replace: true })
    } catch {
      toast('error', 'Code incorrect. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      illustration="/illustrations/onb-3.svg"
      title="Votre espace, en sécurité."
      subtitle="Chaque mission est vérifiée de bout en bout : paiement séquestré, preuves et remise confirmée."
    >
      <Card className="w-full p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-palme-50 text-palme-500">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-encre-900">Vérification</h1>
          <p className="mt-1 text-sm text-encre-600">
            Un code à 6 chiffres a été envoyé{user?.email ? ` à ${user.email}` : ''}. (Mode simulé : saisissez n’importe quel code.)
          </p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Code de vérification"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            placeholder="••••••"
            className="text-center font-mono text-xl tracking-[0.4em]"
            autoComplete="one-time-code"
          />
          <Button type="submit" size="lg" className="w-full" loading={loading} disabled={otp.length !== 6}>
            Vérifier
          </Button>
        </form>
      </Card>
    </AuthLayout>
  )
}
