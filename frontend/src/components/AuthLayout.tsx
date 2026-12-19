import type { ReactNode } from 'react'

/**
 * Coquille des pages auth : panneau de marque à gauche (desktop),
 * formulaire à droite. Sur mobile, seul le formulaire s'affiche
 * avec un bandeau de marque compact en haut.
 */
export function AuthLayout({
  illustration,
  title,
  subtitle,
  children,
}: {
  illustration: string
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Panneau de marque — desktop */}
      <aside className="pagne-bg-dark relative hidden flex-col justify-between overflow-hidden bg-nuit-900 p-10 text-white lg:flex xl:p-14">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-soleil-500 font-display text-xl font-bold text-nuit-950">
            R
          </div>
          <span className="font-display text-lg font-bold">Relais Diaspora</span>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <img
            src={illustration}
            alt=""
            width="320"
            height="220"
            className="aspect-[16/11] w-full max-w-md rounded-3xl bg-white/95 object-contain p-4 shadow-2xl"
          />
        </div>

        <div>
          <h2 className="font-display text-3xl font-bold leading-tight">{title}</h2>
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-white/70">{subtitle}</p>
        </div>
      </aside>

      {/* Colonne formulaire */}
      <main className="flex flex-col bg-sable-50 px-4 pb-8 pt-[max(2rem,env(safe-area-inset-top))] sm:px-8">
        {/* Marque compacte — mobile */}
        <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-nuit-900 font-display text-lg font-bold text-soleil-400">
            R
          </div>
          <span className="font-display text-base font-bold text-encre-900">Relais Diaspora</span>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  )
}
