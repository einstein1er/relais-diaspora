/** Formatage FCFA : 25000 → « 25 000 FCFA » (espace fine insécable → espace normal). */
export const formatXof = (n: number | null | undefined): string =>
  n == null ? '—' : `${n.toLocaleString('fr-FR').replace(/\u202F/g, ' ')} FCFA`

export const formatDate = (iso?: string | null): string =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export const formatDateTime = (iso?: string | null): string =>
  iso
    ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—'

export const timeAgo = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return "à l'instant"
  if (min < 60) return `il y a ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `il y a ${h} h`
  const d = Math.floor(h / 24)
  return `il y a ${d} j`
}
