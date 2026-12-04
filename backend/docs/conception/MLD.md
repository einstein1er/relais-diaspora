# MLD : voir la description des tables dans les migrations `database/migrations/`

Tous les montants sont des entiers XOF. Dates en UTC (`timestamptz`).
Tables : users, provider_profiles, otp_codes, requests (+ details JSONB), request_items, offers, missions,
mission_steps, proofs, reviews, messages, detection_logs, alerts, settings, payments, ledger_entries,
webhook_events, disputes.

Ecart avec le MLD discute : `missions.delivery_code_enc` (code chiffre) s'ajoute a `delivery_code_hash`,
pour que le client puisse revoir son code. Le hash sert a la verification (usage unique).
