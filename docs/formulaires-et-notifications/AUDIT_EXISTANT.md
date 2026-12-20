# Audit de l'existant — formulaires Doumaflow-Site

Date : 2026-12-20. Périmètre : `Landing_Page/Doumaflow-Site` (site statique Vercel, projet `doumaflow`).

## Inventaire des formulaires

Un **seul formulaire** existe : « Demande de démonstration » (`<form id="f">`), dupliqué à l'identique sur les 5 pages localisées : `index.html` (fr), `en/`, `bm/`, `zh/`, `ar/`.

| Champ | Obligatoire | Type |
|---|---|---|
| `name` (Nom) | oui | text |
| `company` (Entreprise) | oui | text |
| `email` | oui | email |
| `phone` | non | tel |
| `size` (Taille) | non | select (7 options) |
| `need` (Besoin) | non | textarea |
| `site` | — | honeypot anti-bot |
| `_lang` | — | hidden (fr/en/bm/zh/ar) |

Aucun autre formulaire (contact, newsletter, devis, candidature…) n'existe. Les boutons « Commencer gratuitement » pointent vers l'app externe `doumaflow-app.vercel.app` (hors périmètre de ce dépôt).

## Anomalies constatées (avant correction)

1. **Aucun backend** : `assets/site.js` interceptait le submit puis ouvrait `wa.me/<num>?text=…` (ou `mailto:` si `waNumber` vide). Aucune donnée n'était transmise à un serveur.
2. **Faux message de succès** : `s.textContent = 'Demande envoyée ✓'` s'affichait dès que le lien WhatsApp/email s'ouvrait — sans aucune preuve de réception.
3. **Perte silencieuse** : si le visiteur fermait WhatsApp ou son client mail sans envoyer, la demande disparaissait définitivement.
4. **Pas de base de données, pas de journalisation, pas de back-office, pas d'accusé de réception.**
5. Validation email uniquement côté client (regex JS), aucune validation serveur.
6. Anti-spam limité à un honeypot ; pas de rate limiting, pas de CAPTCHA.
7. Pas de protection double-clic (le bouton restait cliquable).
8. Mention légale/confidentialité annoncait une transmission « par email ou WhatsApp » — ce qui n'était pas effectif.

## Corrections apportées

- `POST /api/leads` : validation serveur, honeypot, délai minimal, rate limit IP, Turnstile optionnel.
- Enregistrement persistant Supabase **avant** toute notification (la DB est la source de vérité).
- Notifications réelles : e-mail admin (Resend), accusé visiteur, WhatsApp (Meta Cloud API).
- Journal `notification_attempts` + statuts par canal sur chaque demande.
- Cron `/api/cron/retry` pour les renvois automatiques (max 5 tentatives).
- Back-office `/admin` + API `/api/admin/*` (JWT-like bearer `ADMIN_TOKEN`) : liste, filtres, statuts, commentaires, assignation, renvoi manuel, export CSV, test de connexion.
- Frontend : bouton désactivé pendant l'envoi, référence affichée, conservation des champs en cas d'échec.
