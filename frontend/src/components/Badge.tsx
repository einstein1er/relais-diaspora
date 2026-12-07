import type { ReactNode } from 'react'

type Tone = 'nuit' | 'soleil' | 'palme' | 'argile' | 'sable' | 'neutral'

const tones: Record<Tone, string> = {
  nuit: 'bg-nuit-100 text-nuit-900',
  soleil: 'bg-soleil-300/40 text-nuit-950',
  palme: 'bg-palme-50 text-palme-600',
  argile: 'bg-argile-50 text-argile-600',
  sable: 'bg-sable-100 text-encre-600',
  neutral: 'bg-slate-100 text-slate-600',
}

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
