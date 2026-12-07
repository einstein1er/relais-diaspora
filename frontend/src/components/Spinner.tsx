export function Spinner({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-[3px] border-sable-200 border-t-nuit-900 ${className}`}
      role="status"
      aria-label="Chargement"
    />
  )
}
