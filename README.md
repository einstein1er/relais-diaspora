# Relais Diaspora

Plateforme de mise en relation entre membres de la diaspora et intervenants de confiance pour des services (courses, services, logement, construction).

## État du projet — backend terminé

Le backend Laravel est **complet et fonctionnel** :

- 29 tests, 160 assertions — tous verts
- Docker Compose avec 3 réseaux isolés (frontend, backend, data)
- API REST documentée dans `docs/openapi.yaml`
- CI GitHub Actions : tests Pest + scan de secrets gitleaks sur chaque PR
- Sécurité : secrets hors Git, RGPD, restriction chat, double confirmation paiement

## Démarrage rapide

```bash
git clone [https://github.com/einstein1er/relais-diaspora.git](https://github.com/einstein1er/relais-diaspora.git)
cd relais-diaspora
docker compose up -d --build
```

Le backend tourne sur `http://localhost:8000`. La base PostgreSQL et Redis sont sur le réseau `data`, isolées du frontend.

## Structure


## API — contrat

Toutes les routes sont documentées dans `docs/openapi.yaml` (OpenAPI 3.1). Principaux domaines :

- **Auth** : inscription, OTP, validation intervenant
- **Requests** : création et consultation de demandes
- **Offers** : soumission et acceptation d'offres
- **Missions** : cycle de vie, étapes, livraison avec code
- **Messaging** : chat par mission, avec restriction si compte restreint
- **Payments** : escrow, idempotence, double confirmation, litiges
- **Moderation** : alertes et résolution de litiges (responsable)

Base URL : `http://localhost:8000/api/v1`

## Sécurité

- Secrets dans `backend/.env` (ignoré par Git, jamais commité)
- Scan gitleaks sur chaque PR (CI)
- Chat restreint pour comptes signalés
- Paiement : double confirmation (OTP) avant libération des fonds
- RGPD : export et suppression des données utilisateur

## CI

Chaque PR vers `develop` déclenche :

1. Tests Pest sur PostgreSQL 16 + Redis 7
2. Scan de secrets gitleaks

Voir `.github/workflows/ci.yml`.

## Prochaines étapes

- **Front-end PWA** : à démarrer, en consommant `docs/openapi.yaml`
- Déploiement production (à définir)

## Binôme — comment démarrer le front

1. Lis `docs/openapi.yaml` pour connaître toutes les routes et schémas.
2. Crée une branche `feat/frontend-init` depuis `develop`.
3. Structure recommandée : PWA (Vite + React ou Vue), appels API vers `http://localhost:8000/api/v1`.
4. Respecte les 3 réseaux Docker : le frontend ne doit accéder qu'au backend, jamais directement à la base ou Redis.
