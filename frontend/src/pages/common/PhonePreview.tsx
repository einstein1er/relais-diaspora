/**
 * Aperçu « téléphone » — cadre fixe 390×844 (iPhone 14),
 * le contenu défile À L'INTÉRIEUR du cadre via l'iframe.
 */
export default function PhonePreview() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-3 overflow-hidden bg-neutral-100 p-4">
      {/* Cadre téléphone — ratio 390/844 ≈ 9/19.5 */}
      <div className="max-h-full max-w-[92vw] shrink-0">
        <div className="h-[min(844px,calc(100dvh-4.5rem))] w-auto max-w-[92vw] aspect-[9/19.5] rounded-[2.8rem] bg-neutral-900 p-[10px] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.35)]">
          <div className="h-full w-full overflow-hidden rounded-[2.2rem] bg-black">
            <iframe
              src="/"
              title="Aperçu mobile de Relais Diaspora"
              className="block h-full w-full border-0 bg-sable-50"
            />
          </div>
        </div>
      </div>

      <p className="shrink-0 text-[11px] text-neutral-500">
        Relais Diaspora — aperçu mobile ·{' '}
        <a href="/" className="font-semibold text-neutral-700 underline underline-offset-2">
          ouvrir en plein écran
        </a>
      </p>
    </div>
  )
}
