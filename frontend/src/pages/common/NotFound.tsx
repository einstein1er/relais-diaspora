import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/Button'
import { Card } from '@/components/Card'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-dvh items-center justify-center bg-sable-50 px-4">
      <Card className="w-full max-w-md p-8 text-center">
        <p className="font-display text-6xl font-bold text-nuit-900">404</p>
        <h1 className="mt-3 font-display text-xl font-bold text-encre-900">Page introuvable</h1>
        <p className="mt-2 text-sm text-encre-600">La page que vous cherchez n’existe pas ou a été déplacée.</p>
        <Button className="mt-6 w-full" onClick={() => navigate('/')}>
          Retour à l’accueil
        </Button>
      </Card>
    </div>
  )
}
