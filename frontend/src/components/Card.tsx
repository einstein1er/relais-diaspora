import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  className?: string
  /** Teinte sombre pour écrans d'accueil (motif pagne + dégradé nuit). */
  hero?: boolean
}

export function Card({ children, className = '', hero = false }: Props) {
  if (hero) {
    return (
      <div className={`card-hero relative overflow-hidden rounded-2xl text-white shadow-douce ${className}`}>
        {children}
      </div>
    )
  }
  return (
    <div className={`rounded-2xl border border-sable-200 bg-white shadow-carte ${className}`}>
      {children}
    </div>
  )
}
