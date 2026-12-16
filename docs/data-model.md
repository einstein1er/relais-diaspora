# Modèle de données — Relais Diaspora

## MCD (Modèle Conceptuel de Données)

```mermaid
erDiagram
    USER ||--o{ REQUEST : creates
    USER ||--o{ OFFER : submits
    USER ||--o{ MISSION : participates
    USER ||--o{ MESSAGE : sends
    USER ||--o{ PAYMENT : initiates
    REQUEST ||--o{ OFFER : receives
    OFFER ||--|| MISSION : creates
    MISSION ||--o{ MESSAGE : contains
    MISSION ||--o{ MISSION_STEP : has
    MISSION ||--o{ PAYMENT : has
    PAYMENT ||--o| DISPUTE : triggers
    DISPUTE ||--o{ ALERT : generates
    USER ||--o| PROVIDER_PROFILE : has
```

## MLD (Modèle Logique de Données)

### users
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK, auto-increment |
| pseudo | varchar(50) | unique, not null |
| email | varchar(255) | unique, not null |
| phone | varchar(20) | unique, not null |
| password | varchar(255) | not null |
| role | enum | client, provider, admin |
| status | enum | active, restricted |
| email_verified_at | timestamp | nullable |
| created_at / updated_at | timestamp | auto |

### provider_profiles
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| user_id | bigint | FK → users.id, unique |
| id_document_path | varchar(255) | not null |
| validation_status | enum | pending, approved, rejected |
| validated_at | timestamp | nullable |
| created_at / updated_at | timestamp | auto |

### otps
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| user_id | bigint | FK → users.id |
| code | varchar(6) | not null |
| purpose | enum | login, payment_confirm |
| expires_at | timestamp | not null |
| used_at | timestamp | nullable |
| created_at / updated_at | timestamp | auto |

### requests
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| client_id | bigint | FK → users.id |
| type | enum | course, service, house, construction |
| title | varchar(255) | not null |
| description | text | nullable |
| location_text | varchar(255) | nullable |
| budget_cap_xof | integer | nullable |
| deadline_at | timestamp | nullable |
| details | jsonb | nullable |
| state | enum | published, assigned, cancelled |
| created_at / updated_at | timestamp | auto |

### offers
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| request_id | bigint | FK → requests.id |
| provider_id | bigint | FK → users.id |
| price_xof | integer | not null |
| delay_hours | integer | not null |
| message | text | nullable |
| status | enum | pending, accepted, rejected |
| created_at / updated_at | timestamp | auto |

### missions
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| request_id | bigint | FK → requests.id |
| offer_id | bigint | FK → offers.id, unique |
| client_id | bigint | FK → users.id |
| provider_id | bigint | FK → users.id |
| state | enum | assigned, in_progress, proof_uploaded, en_route, delivered, confirmed, cancelled |
| delivery_code | varchar(6) | not null |
| created_at / updated_at | timestamp | auto |

### mission_steps
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id |
| state | enum | in_progress, proof_uploaded, en_route |
| note | text | nullable |
| created_at | timestamp | auto |

### messages
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id |
| sender_id | bigint | FK → users.id |
| body | text | not null, max 1000 |
| was_masked | boolean | default false |
| created_at | timestamp | auto |

### payments
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id |
| amount_xof | integer | not null |
| state | enum | initiated, escrowed, released, refunded, disputed |
| idempotency_key | varchar(255) | unique, not null |
| psp_reference | varchar(255) | nullable |
| confirmed_at | timestamp | nullable |
| created_at / updated_at | timestamp | auto |

### disputes
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| payment_id | bigint | FK → payments.id |
| opened_by | bigint | FK → users.id |
| reason | text | not null |
| decision | enum | pending, pay, refund |
| resolved_at | timestamp | nullable |
| created_at / updated_at | timestamp | auto |

### alerts
| Champ | Type | Contrainte |
|---|---|---|
| id | bigint | PK |
| dispute_id | bigint | FK → disputes.id, nullable |
| type | varchar(50) | not null |
| payload | jsonb | nullable |
| resolved_at | timestamp | nullable |
| created_at | timestamp | auto |

## Conventions front-end

Pour que les attributs HTML correspondent au backend :

- **id** : `id` (numérique, auto)
- **class** : kebab-case, ex. `request-card`, `offer-item`, `mission-status`
- **name** : camelCase, identique aux champs backend, ex. `title`, `description`, `budgetCapXof`, `deadlineAt`
- **data-*** : pour les attributs non standard, ex. `data-request-id`, `data-mission-state`
- Les montants sont toujours en **XOF entiers** (pas de centimes)
- Les dates sont en **ISO 8601** (`YYYY-MM-DDTHH:MM:SSZ`)
- Les enums sont en **snake_case** côté backend, à convertir en kebab-case côté front si besoin pour l'affichage
