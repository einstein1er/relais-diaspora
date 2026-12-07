/** Avatar avec initiales — pseudonyme seul, jamais de contact. */
export function Avatar({ pseudo, url, size = 'md' }: { pseudo: string; url?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-9 w-9 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-xl' }
  const initials = pseudo
    .split(/[\s_]+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  if (url) {
    return (
      <img
        src={url}
        alt={`Avatar de ${pseudo}`}
        className={`${sizes[size]} shrink-0 rounded-full object-cover ring-2 ring-white`}
      />
    )
  }
  return (
    <div
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-nuit-700 to-nuit-900 font-bold text-soleil-300 ring-2 ring-white`}
      aria-hidden="true"
    >
      {initials}
    </div>
  )
}
