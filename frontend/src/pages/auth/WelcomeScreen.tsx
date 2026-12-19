import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bike, Home, Eye, ChartLine } from 'lucide-react'
import { useAuth } from '@/lib/auth'

const TRAIL = 'M40 170 C 90 120, 120 60, 180 60 S 250 120, 280 80'

const chips = [
  { icon: Bike, label: 'Course' },
  { icon: Home, label: 'Service à domicile' },
  { icon: Eye, label: 'Garde de maison' },
  { icon: ChartLine, label: 'Suivi de chantier' },
]

const TITLE = 'Confiez, on s’en occupe'

/**
 * Écran d'accueil unique — mise en scène animée au chargement :
 * logo ressort, trajet pointillé qui se dessine, enveloppe qui suit
 * le chemin, titre mot par mot, chips en cascade, parallaxe douce.
 * Remplace l'ancien carrousel de slides.
 */
export default function WelcomeScreen() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const parallaxRef = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  const raf = useRef(0)

  // Parallaxe légère du motif zigzag, suit le doigt/doigt pointeur.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = parallaxRef.current
    if (!el) return

    const onMove = (e: PointerEvent) => {
      pos.current.tx = (e.clientX / window.innerWidth - 0.5) * 24
      pos.current.ty = (e.clientY / window.innerHeight - 0.5) * 24
    }
    const loop = () => {
      const p = pos.current
      p.x += (p.tx - p.x) * 0.06
      p.y += (p.ty - p.y) * 0.06
      el.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`
      raf.current = requestAnimationFrame(loop)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    raf.current = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(raf.current)
    }
  }, [])

  const words = TITLE.split(' ')

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-nuit-900 text-white">
      {/* Motif zigzag en parallaxe */}
      <div ref={parallaxRef} className="pagne-bg wl-parallax" aria-hidden="true" />
      {/* Halo ambiant */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-nuit-700/40 blur-3xl" />

      {/* Cœurs flottants */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="wl-heart">♥</span>
        <span className="wl-heart">♥</span>
        <span className="wl-heart">♥</span>
        <span className="wl-heart">♥</span>
      </div>

      {/* Lien discret — haut droite */}
      <div className="wl-links absolute right-4 top-[max(0.75rem,env(safe-area-inset-top))] z-20">
        <button
          type="button"
          onClick={() => navigate(isAuthenticated ? '/app' : '/connexion')}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-3 text-sm font-bold text-soleil-300 underline-offset-4 transition-colors hover:text-soleil-400 hover:underline"
        >
          {isAuthenticated ? 'Mon espace' : 'Se connecter'}
        </button>
      </div>

      {/* Contenu central */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 pt-[max(2.5rem,env(safe-area-inset-top))] text-center">
        {/* Logo */}
        <div className="relative">
          <span aria-hidden="true" className="wl-glow absolute -inset-3 rounded-[1.6rem] bg-soleil-500/30 blur-xl" />
          <div className="wl-logo-in wl-breathe relative flex h-16 w-16 items-center justify-center rounded-3xl bg-soleil-500 font-display text-3xl font-bold text-nuit-950 shadow-[0_8px_30px_rgba(232,163,61,0.4)]">
            R
          </div>
        </div>

        {/* Illustration animée */}
        <div className="wl-card-float mt-9 rounded-3xl bg-white/95 p-3 shadow-2xl ring-1 ring-white/20">
          <svg viewBox="0 0 320 220" className="block aspect-[16/11] w-64 sm:w-72" role="img" aria-label="Un colis voyage le long d'un trajet pointillé jusqu'à un point sur la carte">
            <defs>
              {/* Le trajet pointillé se révèle progressivement de gauche à droite */}
              <clipPath id="wlClip">
                <rect className="wl-clip-rect" x="0" y="0" width="320" height="220" />
              </clipPath>
            </defs>

            {/* Trajet pointillé */}
            <g clipPath="url(#wlClip)">
              <path d={TRAIL} fill="none" stroke="#E8A33D" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" />
            </g>

            {/* Point de départ */}
            <g className="wl-pop-dot">
              <circle cx="40" cy="170" r="10" fill="#1F7A5A" />
              <circle cx="40" cy="170" r="4" fill="#FBF5EA" />
            </g>

            {/* Onde derrière le repère */}
            <circle className="wl-pin-glow" cx="280" cy="72" r="16" fill="none" stroke="#C4583A" strokeWidth="3" />

            {/* Repère de lieu */}
            <g className="wl-pin" transform="translate(268 40)">
              <path d="M12 0a12 12 0 0 0-12 12c0 9 12 20 12 20s12-11 12-20A12 12 0 0 0 12 0z" fill="#C4583A" />
              <circle cx="12" cy="12" r="5" fill="#FBF5EA" />
            </g>

            {/* Enveloppe : suit le trajet (animateMotion), léger flottement ensuite */}
            <g className="wl-envelope">
              <animateMotion dur="1.4s" begin="0.95s" fill="freeze" rotate="auto" path={TRAIL} />
              <g className="wl-envelope-inner">
                <rect x="-17" y="-12" width="34" height="24" rx="5" fill="#E8A33D" />
                <path d="M-17 -12 L0 1 L17 -12" fill="none" stroke="#1B2A4A" strokeWidth="3" strokeLinejoin="round" />
              </g>
            </g>

            {/* Soleil décoratif */}
            <circle cx="290" cy="180" r="14" fill="#E8A33D" opacity="0.5" />
          </svg>
        </div>

        {/* Titre mot par mot */}
        <h1 className="wl-words mt-8 font-display text-3xl font-bold leading-tight sm:text-4xl">
          {words.map((w, idx) => (
            <span key={idx} className="wl-mask">
              <span className="wl-word">{w}&nbsp;</span>
            </span>
          ))}
        </h1>

        {/* Sous-titre */}
        <p className="wl-soft wl-soft-1 mt-4 max-w-sm text-[15px] leading-relaxed text-white/75">
          Course, service à domicile, garde de maison, suivi de chantier : un intervenant de confiance s’en charge au pays.
        </p>

        {/* Chips services — cascade */}
        <div className="wl-chips mt-6 flex flex-wrap items-center justify-center gap-2">
          {chips.map((c) => (
            <span
              key={c.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white/85 backdrop-blur"
            >
              <c.icon className="h-3.5 w-3.5 text-soleil-400" aria-hidden="true" />
              {c.label}
            </span>
          ))}
        </div>
      </main>

      {/* Lien discret — bas centre */}
      <div className="wl-links wl-links-bottom relative z-20 flex justify-center pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => navigate('/app')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-4 text-sm font-bold text-soleil-300 underline-offset-4 transition-colors hover:text-soleil-400 hover:underline"
          >
            Accéder à mon espace
          </button>
        ) : (
          <p className="text-sm text-white/60">
            Pas encore de compte ?{' '}
            <button
              type="button"
              onClick={() => navigate('/inscription')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-2 font-bold text-soleil-300 underline-offset-4 transition-colors hover:text-soleil-400 hover:underline"
            >
              S’inscrire
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
