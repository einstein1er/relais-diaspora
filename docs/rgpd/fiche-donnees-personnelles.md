# Fiche de traitement des données personnelles

## Projet
Relais Diaspora — plateforme de mise en relation entre membres de la diaspora et prestataires de services.

## Responsable du traitement
Équipe projet Relais Diaspora (étudiants, cadre pédagogique).

## Finalités
- Créer un compte et authentifier les utilisateurs.
- Publier des demandes de service et recevoir des offres.
- Organiser les missions, le chat et les paiements simulés.
- Détecter les tentatives de contournement de la plateforme.
- Gérer les litiges et la modération.

## Données collectées
- Identité : nom, e-mail, téléphone, pays, ville.
- Compte : rôle, statut de vérification, mot de passe haché.
- Missions : titres, descriptions, villes, montants, statuts.
- Messages : contenu des messages, métadonnées de modération.
- Paiements : montants, statuts, références PSP simulées.
- Sécurité : journaux de détection, alertes, litiges.

## Base légale
- Exécution du contrat : gestion des missions et paiements.
- Intérêt légitime : sécurité, prévention de la fraude, modération.
- Consentement : communications optionnelles.

## Durée de conservation
- Compte actif : durée de la relation.
- Compte supprimé : anonymisation ou suppression sous 30 jours.
- Journaux de sécurité : 12 mois.
- Données de paiement : 3 ans (obligations comptables simulées).

## Destinataires
- Utilisateurs de la plateforme (données minimales).
- Prestataires concernés par une mission.
- Administrateurs/modérateurs.
- Fournisseurs techniques : hébergeur, PSP simulé, LiveKit.

## Sécurité
- Mots de passe hachés (bcrypt via Laravel).
- Tokens Sanctum pour l'API.
- Validation des entrées (FormRequest).
- Contrôle d'accès par rôles (policies/middleware).
- Chiffrement TLS en production.
- Secrets hors du dépôt Git (.env ignoré, gitleaks).

## Droits des personnes
Accès, rectification, suppression, portabilité, opposition, limitation. Contact : privacy@relais-diaspora.example (à remplacer).

## Transferts hors UE
Hébergement à préciser selon le fournisseur choisi. Si transfert hors UE, clauses contractuelles types requises.

## IA
L'IA est utilisée pour la détection de contournement (corpus de messages, règles + heuristiques). Décisions sensibles (blocage, litige) restent revues par un humain.
