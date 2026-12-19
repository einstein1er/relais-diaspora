/**
 * Illustrations animées de l'espace applicatif — SVG plat aux formes
 * arrondies, palette de l'app (nuit, soleil, palme, argile, sable).
 * Animations en CSS (classes `il-*`, transform/opacity uniquement).
 * prefers-reduced-motion : l'animation globale les neutralise.
 */

const svgProps = {
  viewBox: '0 0 220 140',
  className: 'block h-auto w-full',
  'aria-hidden': true as const,
  focusable: false as const,
}

/** Couche commune : sol + ombre douce pour ancrer la scène. */
function Ground({ y = 118 }: { y?: number }) {
  return (
    <g>
      <rect x="0" y={y} width="220" height={140 - y} fill="#f4ecdb" />
      <rect x="0" y={y} width="220" height="6" rx="3" fill="#e4d9c0" />
    </g>
  )
}

/** Moto-livraison avec colis : roues qui tournent, camionnet qui rebondit,
 *  colis qui saute, traits de vitesse — scène « livraison ». */
export function DeliveryScene() {
  return (
    <svg {...svgProps}>
      <Ground />
      {/* soleil décoratif */}
      <circle cx="188" cy="26" r="12" fill="#e8a33d" opacity="0.55" />
      {/* nuage qui dérive */}
      <g className="il-cloud" fill="#ffffff" opacity="0.9">
        <ellipse cx="52" cy="30" rx="16" ry="8" />
        <ellipse cx="64" cy="24" rx="12" ry="7" />
        <ellipse cx="42" cy="25" rx="9" ry="6" />
      </g>

      {/* ombre du véhicule */}
      <ellipse className="il-shadow" cx="110" cy="112" rx="52" ry="7" fill="#1b2a4a" opacity="0.12" />

      {/* traits de vitesse */}
      <g stroke="#c9822a" strokeWidth="4" strokeLinecap="round" className="il-speeds">
        <line x1="18" y1="86" x2="44" y2="86" />
        <line x1="8" y1="98" x2="38" y2="98" />
        <line x1="22" y1="110" x2="48" y2="110" />
      </g>

      {/* moto + colis */}
      <g className="il-bike">
        {/* roues */}
        <g className="il-wheel">
          <circle cx="78" cy="96" r="17" fill="none" stroke="#1b2a4a" strokeWidth="5" />
          <circle cx="78" cy="96" r="5" fill="#1b2a4a" />
          <line x1="78" y1="79" x2="78" y2="113" stroke="#1b2a4a" strokeWidth="3" />
          <line x1="61" y1="96" x2="95" y2="96" stroke="#1b2a4a" strokeWidth="3" />
        </g>
        <g className="il-wheel">
          <circle cx="146" cy="96" r="17" fill="none" stroke="#1b2a4a" strokeWidth="5" />
          <circle cx="146" cy="96" r="5" fill="#1b2a4a" />
          <line x1="146" y1="79" x2="146" y2="113" stroke="#1b2a4a" strokeWidth="3" />
          <line x1="129" y1="96" x2="163" y2="96" stroke="#1b2a4a" strokeWidth="3" />
        </g>
        {/* fourche / guidon */}
        <path d="M78 96 L96 62 L112 62" fill="none" stroke="#1b2a4a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="114" cy="62" r="5" fill="#c4583a" />
        {/* arceau / siège */}
        <path d="M96 62 L126 58 L140 74" fill="none" stroke="#1b2a4a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        {/* boîte à gants */}
        <rect x="88" y="66" width="26" height="18" rx="7" fill="#2f4570" />
        {/* siège passager */}
        <rect x="122" y="56" width="24" height="10" rx="5" fill="#1b2a4a" />
        {/* pot d'échappement */}
        <rect x="66" y="88" width="22" height="9" rx="4.5" fill="#c9822a" />
        {/* colis sur le porte-bagages */}
        <g className="il-parcel">
          <rect x="140" y="34" width="30" height="26" rx="5" fill="#e8a33d" />
          <path d="M140 40 L155 51 L170 40" fill="none" stroke="#1b2a4a" strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="152" y="34" width="6" height="26" fill="#c9822a" opacity="0.55" />
        </g>
      </g>

      {/* petites fumées */}
      <g fill="#9aa8c4" className="il-smoke">
        <circle cx="60" cy="82" r="4" />
        <circle cx="52" cy="72" r="5.5" />
        <circle cx="44" cy="60" r="7" />
      </g>
    </svg>
  )
}

/** Remise d'un colis : le paquet passe de main en main en arc, coche verte. */
export function HandOverScene() {
  return (
    <svg {...svgProps}>
      <Ground />
      {/* personne qui remet (gauche, argile) */}
      <g className="il-person-l">
        <circle cx="62" cy="52" r="14" fill="#e8b48c" />
        <path d="M62 36 a14 14 0 0 1 0 0 z" fill="#1b2a4a" />
        <rect x="48" y="66" width="28" height="40" rx="12" fill="#c4583a" />
        {/* bras tendu vers le colis */}
        <rect x="72" y="70" width="34" height="10" rx="5" fill="#e8b48c" transform="rotate(-8 72 75)" />
        <circle cx="104" cy="66" r="6" fill="#e8b48c" />
      </g>
      {/* personne qui reçoit (droite, palme) */}
      <g className="il-person-r">
        <circle cx="162" cy="52" r="14" fill="#8a5a3b" />
        <path d="M148 46 a14 14 0 0 1 28 0 l0 -6 a14 10 0 0 0 -28 0 z" fill="#1b2a4a" />
        <rect x="148" y="66" width="28" height="40" rx="12" fill="#1f7a5a" />
        <rect x="118" y="72" width="32" height="10" rx="5" fill="#8a5a3b" transform="rotate(8 118 77)" />
        <circle cx="116" cy="80" r="6" fill="#8a5a3b" />
      </g>

      {/* colis qui voyage de gauche à droite en arc */}
      <g className="il-handoff">
        <rect x="-16" y="-11" width="32" height="22" rx="5" fill="#e8a33d" />
        <path d="M-16 -6 L0 3 L16 -6" fill="none" stroke="#1b2a4a" strokeWidth="3" strokeLinejoin="round" />
      </g>

      {/* coche de réussite */}
      <g className="il-check">
        <circle cx="186" cy="34" r="12" fill="#1f7a5a" />
        <path d="M180 34 l4.5 4.5 L193 29" fill="none" stroke="#fbf5ea" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

/** Parcours : trajet pointillé + point qui le parcourt en boucle. */
export function JourneyScene() {
  const trail = 'M24 112 C 62 62, 88 112, 124 74 S 188 66, 200 40'
  return (
    <svg {...svgProps}>
      <Ground />
      <circle cx="200" cy="34" r="10" fill="#c4583a" opacity="0.8" />
      <path d={trail} fill="none" stroke="#e8a33d" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
      <circle cx="24" cy="112" r="9" fill="#1f7a5a" />
      <circle cx="24" cy="112" r="4" fill="#fbf5ea" />
      <g className="il-traveler">
        <circle r="11" fill="#1b2a4a" />
        <circle r="4.5" fill="#e8a33d" />
        <animateMotion dur="5s" repeatCount="indefinite" rotate="0" path={trail} />
      </g>
      <circle className="il-ring" cx="200" cy="34" r="10" fill="none" stroke="#c4583a" strokeWidth="3" />
    </svg>
  )
}

/** Argent : pièces qui montent vers un téléphone-mission, étincelles. */
export function WalletScene() {
  const coins = [{ x: 66 }, { x: 110 }, { x: 154 }]
  return (
    <svg {...svgProps}>
      <Ground />
      {/* téléphone */}
      <g>
        <rect x="72" y="26" width="76" height="92" rx="14" fill="#1b2a4a" />
        <rect x="80" y="36" width="60" height="66" rx="9" fill="#f2f5fb" />
        <rect x="92" y="44" width="36" height="8" rx="4" fill="#c9822a" />
        <rect x="86" y="62" width="48" height="7" rx="3.5" fill="#dfe5f0" />
        <rect x="86" y="74" width="34" height="7" rx="3.5" fill="#dfe5f0" />
        <circle cx="110" cy="96" r="8" fill="#1f7a5a" />
      </g>
      {/* pièces qui s'élèvent */}
      <g className="il-coins">
        {coins.map((c, i) => (
          <g key={i} className="il-coin">
            <circle cx={c.x} cy="128" r="11" fill="#e8a33d" stroke="#c9822a" strokeWidth="3" />
            <text x={c.x} y="132" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1b2a4a" fontFamily="system-ui">F</text>
          </g>
        ))}
      </g>
      {/* étincelles */}
      <g className="il-spark" fill="#e8a33d">
        <path d="M52 44 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" />
        <path d="M180 58 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" />
      </g>
    </svg>
  )
}

/** Personnes & confiance : deux profils + bouclier à coche. */
export function TeamScene() {
  return (
    <svg {...svgProps}>
      <Ground />
      {/* personne gauche */}
      <g className="il-person-l">
        <circle cx="66" cy="54" r="15" fill="#e8b48c" />
        <path d="M51 50 a15 15 0 0 1 30 0 z" fill="#1b2a4a" />
        <rect x="50" y="68" width="32" height="44" rx="13" fill="#c4583a" />
      </g>
      {/* personne droite */}
      <g className="il-person-r">
        <circle cx="154" cy="54" r="15" fill="#8a5a3b" />
        <path d="M139 50 a15 15 0 0 1 30 0 z" fill="#1b2a4a" />
        <rect x="138" y="68" width="32" height="44" rx="13" fill="#1f7a5a" />
      </g>
      {/* bouclier confiance */}
      <g className="il-shield">
        <path d="M110 30 l16 6 v10 c0 12 -7 19 -16 23 c-9 -4 -16 -11 -16 -23 v-10 z" fill="#2f4570" />
        <path d="M104 46 l5 5 L117 39" fill="none" stroke="#fbf5ea" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

/** Colis en attente : carton scellé + ruban, léger flottement. */
export function ParcelScene() {
  return (
    <svg {...svgProps}>
      <Ground />
      <circle cx="60" cy="30" r="10" fill="#1f7a5a" opacity="0.8" />
      <circle cx="180" cy="30" r="10" fill="#e8a33d" opacity="0.7" />
      {/* ombre + carton */}
      <ellipse cx="110" cy="112" rx="42" ry="6" fill="#1b2a4a" opacity="0.1" />
      <g className="il-parcel-box">
        <rect x="70" y="56" width="80" height="56" rx="8" fill="#e8a33d" />
        <rect x="104" y="56" width="12" height="56" fill="#c9822a" opacity="0.55" />
        <rect x="70" y="80" width="80" height="10" fill="#c9822a" opacity="0.55" />
        {/* rabats du dessus */}
        <path d="M70 56 L88 44 L110 56 L132 44 L150 56" fill="none" stroke="#b45309" strokeWidth="4" strokeLinejoin="round" />
        {/* étiquette */}
        <rect x="118" y="92" width="24" height="14" rx="3" fill="#fbf5ea" />
        <circle cx="124" cy="99" r="3" fill="#c4583a" />
      </g>
      {/* petit avion qui livre */}
      <g className="il-plane">
        <path d="M30 30 l16 -6 10 10 -10 6 -14 -2 z" fill="#1b2a4a" />
        <path d="M46 34 l8 4 -6 8 -8 -4 z" fill="#2f4570" />
        <circle cx="52" cy="30" r="3" fill="#e8a33d" />
      </g>
    </svg>
  )
}
