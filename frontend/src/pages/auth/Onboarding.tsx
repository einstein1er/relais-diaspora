import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/Button'

const slides = [
  {
    img: '/illustrations/onb-1.svg',
    alt: 'Un colis suit une route pointillée jusqu’à un point sur la carte',
    title: 'Confiez, on s’en occupe',
    text: 'Course, service à domicile, garde de maison, suivi de chantier : un intervenant de confiance s’en charge au pays.',
  },
  {
    img: '/illustrations/onb-2.svg',
    alt: 'Un bouclier validé, une photo horodatée et un badge de vérification',
    title: 'Chaque étape vérifiée',
    text: 'Suivez l’avancement en temps réel : photos datées, preuves, code de remise. Vos coordonnées restent confidentielles.',
  },
  {
    img: '/illustrations/onb-3.svg',
    alt: 'Un billet et un cadenas illustrant le paiement séquestré',
    title: 'Payez en confiance',
    text: 'Votre argent est séquestré jusqu’à confirmation de la mission. Litige possible, décision tracée.',
  },
]

/** Splash / onboarding — 3 slides, mobile-first. */
export default function Onboarding() {
  const [i, setI] = useState(0)
  const navigate = useNavigate()
  const slide = slides[i]!

  return (
    <div className="flex min-h-dvh flex-col bg-nuit-900">
      <div className="pagne-bg flex flex-1 flex-col items-center justify-center px-6 text-center text-white">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-soleil-500 font-display text-3xl font-bold text-nuit-950">
          R
        </div>
        <img
          src={slide.img}
          alt={slide.alt}
          width="300"
          height="206"
          className="mt-8 w-64 rounded-3xl bg-white/95 p-3 shadow-xl"
        />
        <h1 className="mt-6 font-display text-3xl font-bold leading-tight">{slide.title}</h1>
        <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-white/75">{slide.text}</p>
      </div>

      <div className="space-y-4 bg-nuit-950 px-6 pb-10 pt-6">
        <div className="flex justify-center gap-2" aria-label={`Diapositive ${i + 1} sur ${slides.length}`}>
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Aller à la diapositive ${idx + 1}`}
              onClick={() => setI(idx)}
              className={`h-2 rounded-full transition-all ${idx === i ? 'w-8 bg-soleil-500' : 'w-2 bg-white/25'}`}
            />
          ))}
        </div>
        {i < slides.length - 1 ? (
          <Button variant="soleil" size="lg" className="w-full" onClick={() => setI(i + 1)}>
            Suivant <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        ) : (
          <div className="space-y-2.5">
            <Button variant="soleil" size="lg" className="w-full" onClick={() => navigate('/inscription')}>
              Créer un compte
            </Button>
            <Button variant="ghost" size="lg" className="w-full text-white hover:bg-white/10" onClick={() => navigate('/connexion')}>
              J’ai déjà un compte
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
