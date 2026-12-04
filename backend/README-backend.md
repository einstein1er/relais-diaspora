# Backend Relais Diaspora : mise en place (Laravel / PHP 8.4)

Ce dossier contient **le code metier** (6 lots). Il se superpose a un Laravel fraichement installe.
Je n'ai pas pu l'executer : lancez les tests et corrigez les ecarts de versions avant toute fusion.

## 1. Installer Laravel et les paquets (a la racine du depot)
```bash
composer create-project laravel/laravel backend      # verifiez la version demandee (Laravel 13)
cd backend
composer require laravel/sanctum laravel/reverb
php artisan install:api                              # cree personal_access_tokens
php artisan install:broadcasting                     # reverb + channels
composer require pestphp/pest pestphp/pest-plugin-laravel --dev -W
php artisan pest:install
composer require larastan/larastan laravel/pint --dev
```

## 2. Copier ce dossier par-dessus
Dezippez `backend/` **dans** le `backend/` du depot en acceptant le remplacement
(Controller.php, DatabaseSeeder.php, Pest.php sont remplaces).

## 3. Quatre modifications manuelles
1. `config/auth.php` : `'providers' => ['users' => ['driver'=>'eloquent','model'=>App\Modules\Identity\Infrastructure\Models\User::class]]`
2. `bootstrap/providers.php` : ajouter `App\Providers\ModulesServiceProvider::class,`
3. `bootstrap/app.php`, dans `->withMiddleware(function (Middleware $middleware) {` :
   `$middleware->alias(['role' => \App\Modules\Identity\Presentation\Middleware\EnsureRole::class]);`
4. `routes/console.php` : `Schedule::command('payments:escalate')->hourly();` (+ `use Illuminate\Support\Facades\Schedule;`)

## 4. Configurer et lancer
```bash
cp .env.example .env && php artisan key:generate
# renseignez DB_PASSWORD et PSP_WEBHOOK_SECRET (chaine aleatoire) dans .env. JAMAIS dans Git.
php artisan migrate --seed
php artisan test        # ou ./vendor/bin/pest
```
Tests Feature : PostgreSQL requis (voir phpunit.testing-note.txt).
Comptes de demo (mot de passe `password123`) : akouvi@demo.test (client), koffi@demo.test (intervenant valide),
ama@demo.test (en attente), manager@demo.test, admin@demo.test. OTP simule : `000000`.

## 5. Lots et branches conseillees
| Lot | Branche | Contenu |
|---|---|---|
| 1 Socle | `feat/f0-schema` | migrations, modeles, enums, seeders, config, provider |
| 2 Identite | `feat/f1-accounts-otp` | register/login/OTP/logout, roles, validation intervenants |
| 3 Demandes | `feat/f2-f8-requests` | 4 types, offres, mission, etapes+preuves, code de remise, policy |
| 4 Chat + detection | `feat/f9-f11-chat-detection` | TextGuard, Detector, messages, alertes, recidive, jeton LiveKit |
| 5 Paiement | `feat/f12-payment` | etats, HMAC, idempotence, journal, litiges, simulateur |
| 6 Tests | `feat/tests-back` | Pest : etats, corpus, droits, contacts, flux complet |

## 6. Routes (/api/v1)
auth/register|login|otp/verify|logout|me · requests (GET/POST), requests/{id}/offers, offers/{id}/accept ·
missions, missions/{id}/steps|deliver|cancel|messages|call-token · payments, payments/{id}/confirm|dispute ·
webhooks/psp · simulator/{payment}/{success|failure|late|replay} (hors production) ·
alerts, disputes/{id}/resolve, providers/pending|approve|reject (responsable).
Pensez a decrire chaque route dans `docs/openapi.yaml` dans la meme PR.

## 7. Points a savoir expliquer (soutenance)
- Pourquoi `Mission::lockForUpdate()` + transaction : eviter les doubles effets.
- Pourquoi `insertOrIgnore` sur `webhook_events.event_id` : idempotence du rejeu.
- Pourquoi les Resources n'exposent que `pseudo` : aucun contact visible.
- Le detecteur : normaliser -> regles -> score -> decision -> journal (`detection_logs`).
- Limites connues : le corpus fourni est un point de depart, vous devez l'enrichir et mesurer vous-memes ;
  le formateur testera des messages inconnus. Cas fragile : « 2 @ 500 » peut etre vu comme un e-mail.
- Non fait ici : Docker/WAF/CI (dossier infra), metadonnees photo valides seulement si l'extension GD est active,
  OpenAPI, Web Push, avis (S), etc.
