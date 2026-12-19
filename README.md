# Relais Diaspora

Plateforme de mise en relation entre membres de la diaspora et intervenants de confiance pour des services au pays : **courses, services à domicile, garde de maison, suivi de chantier**.

Le principe : un client publie une demande, des intervenants font des offres, le client choisit, le paiement est séquestré par la plateforme et libéré à la livraison — avec preuves photo, code de remise et suivi d'étapes.

## État du projet

| Brique | État |
|---|---|
| Backend Laravel | ✅ Complet — API REST, tests Pest, Docker Compose, CI |
| Frontend PWA (React + Vite + Tailwind) | ✅ Complet — mode mocks sans backend + mode API réel |
| PWA mobile | ✅ Icônes, manifest, écran d'accueil animé, aperçu `/preview` |

## Comptes de démonstration

**Un seul compte** en mode mocks (`VITE_USE_MOCKS=true`) :

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@relais.tg` | `RelaisAdmin2026` |

Les données sont persistées en `localStorage` (clé `relais_mock_db_v4`) — les comptes créés via `/inscription` ou les écrans admin sont propres à chaque navigateur. Le mode admin permet de créer des comptes client/intervenant/manager depuis `/app/admin/comptes`.

## Démarrage rapide — frontend seul (mode mocks)

Aucun backend requis : toute l'application fonctionne avec des données simulées.

```bash
git clone https://github.com/einstein1er/relais-diaspora.git
cd relais-diaspora/frontend
npm install
npm run dev
```

- Application : `http://localhost:5174`
- Aperçu « téléphone » (cadre mobile) : `http://localhost:5174/preview`
- Sur le téléphone (même Wi-Fi) : `http://<IP-du-PC>:5174`

Variables utiles dans `frontend/.env` :

```env
VITE_API_URL=http://localhost:8000/api/v1   # API Laravel (si backend lancé)
VITE_USE_MOCKS=true                       # true = données simulées, false = API réelle
```

## Démarrage rapide — stack complète (frontend + backend)

```bash
# Backend (depuis la racine du repo)
docker compose up -d --build   # API sur http://localhost:8000

# Frontend
cd frontend
npm install
# .env : VITE_USE_MOCKS=false pour taper la vraie API
npm run dev
```

Le contrat d'API complet est dans `docs/openapi.yaml` (OpenAPI 3.1) — base URL `/api/v1`.

## Structure du projet

```
relais-diaspora/
├── backend/          # API Laravel (auth, demandes, offres, missions,
│                     # paiements escrow, messagerie, modération, finances)
├── frontend/         # PWA React + Vite + Tailwind + React Query
│   ├── src/app/      # routeur, gardes (auth/rôles), layout, RootGate
│   ├── src/api/      # client HTTP, types, service — httpApi ou mockApi
│   ├── src/features/ # écrans métier (home, requests, missions, provider, staff)
│   ├── src/pages/    # auth (accueil animé, connexion, inscription, OTP)
│   └── e2e/          # tests Playwright (smoke, captures, welcome-links)
├── docs/
│   ├── openapi.yaml  # contrat API complet
│   ├── data-model.md # MCD / MLD
│   └── rgpd/         # conformité données personnelles
└── .github/workflows # CI : tests Pest + scan secrets gitleaks
```

## Fonctionnalités principales

- **4 types de demandes** : course, service à domicile, garde de maison, suivi de chantier
- **Cycle de mission complet** : publication → offres → attribution → étapes → livraison (code de remise) → confirmation → paiement
- **Paiement séquestré** : fonds bloqués jusqu'à la double confirmation, répartition commission plateforme / net intervenant
- **Rôles** : client, intervenant (provider), responsable (modération), administrateur
- **Messagerie** intégrée par mission + appel audio (LiveKit) + notifications temps réel
- **Back-office** : validation des comptes, alertes, litiges, tarification des courses, finances, supervision
- **Hors-ligne** : détection réseau, bannière offline, file d'attente

## Écrans d'accueil & illustrations

- `/` et `/bienvenue` : écran d'accueil **animé unique** (plus de carrousel) — scène SVG chorégraphiée : logo en ressort, trajet qui se dessine, enveloppe qui suit le chemin, titre mot par mot, parallaxe du motif zigzag, cœurs flottants, liens discrets « Se connecter » / « S'inscrire »
- Espace `/app` : illustrations SVG animées (livraison, remise de colis, parcours, portefeuille, équipe) dans les états vides et le hero — `src/components/Illustrations.tsx`
- `/preview` : aperçu de l'app dans un cadre téléphone (390×844)

## Qualité & tests

```bash
cd frontend
npm run lint      # ESLint
npm run test      # Vitest (tests unitaires)
npx playwright test   # e2e : smoke, welcome-links, captures
npm run build    # build de production + service worker PWA
```

- Animations : uniquement `transform`/`opacity`, `prefers-reduced-motion` respecté partout, `100dvh` + `env(safe-area-inset-*)`
- Accessibilité : zones tactiles ≥ 44 px, contrastes AA, `aria-label` sur les scènes décoratives

## Sécurité

- Secrets dans `backend/.env` (jamais commité) — scan gitleaks en CI sur chaque PR
- Chat restreint pour les comptes signalés, modération des litiges avec preuves photos
- Paiement : double confirmation avant libération des fonds, idempotence des transactions
- RGPD : export et suppression des données utilisateur

## Branches

- `develop` — branche commune (backend + docs)
- `feat/frontend-pwa` — frontend PWA complet (ce README inclus)

Les PR vers `develop` déclenchent : tests Pest (PostgreSQL 16 + Redis 7) + scan gitleaks.
