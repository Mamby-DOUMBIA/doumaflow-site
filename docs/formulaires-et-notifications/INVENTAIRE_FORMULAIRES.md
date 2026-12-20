# Inventaire des formulaires

## Existant (couvert par l'implémentation)

| # | Formulaire | Pages | Champs | Endpoint | État |
|---|---|---|---|---|---|
| 1 | Demande de démonstration | `/`, `/en`, `/bm`, `/zh`, `/ar` (`#contact`) | name*, company*, email*, phone, size, need | `POST /api/leads` (`form_type=demo_request`) | ✅ Opérationnel (après config env) |

\* obligatoire.

## Formulaires futurs — comment en ajouter un

Le système est centralisé : tout nouveau formulaire doit :

1. Poster en JSON vers `/api/leads` avec :
   - `form_type` parmi : `demo_request`, `contact`, `quote`, `newsletter`, `support`, `partnership`, `callback`, `application` (liste dans `api/_lib/validate.js`, à étendre si besoin) ;
   - `fields` : objet libre — les champs inconnus sont conservés dans `fields.extra` ;
   - `locale`, `page_url`, `referrer`, `_ts` (timestamp de chargement), `honeypot`, `turnstile`.
2. Ajouter éventuellement une entrée dans `FORM_LABELS` (`api/_lib/notify.js`) pour le libellé e-mail/WhatsApp.
3. Définir des destinataires spécifiques via `EMAIL_TO_BY_FORM` (JSON en env).

Aucun autre formulaire n'existe actuellement dans ce dépôt. Les parcours d'inscription/paiement se trouvent dans l'application `doumaflow-app.vercel.app`, hors de ce périmètre.
