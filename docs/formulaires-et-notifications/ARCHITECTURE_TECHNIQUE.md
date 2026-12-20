# Architecture technique

## Vue d'ensemble

```
Landing pages (index, en, bm, zh, ar)
        │  POST /api/leads  (JSON)
        ▼
api/leads.js  ── validation (api/_lib/validate.js)
        │      anti-spam (honeypot, délai min, rate limit IP, Turnstile optionnel)
        ▼
Supabase Postgres  ◄── SOURCE DE VÉRITÉ (enregistrement AVANT notifications)
   tables : leads, notification_attempts, comments
        │
        ▼
api/_lib/notify.js ── dispatchNotifications(lead)
   ├─ e-mail admin      → Resend API        → notification_attempts
   ├─ accusé visiteur   → Resend API        → notification_attempts
   └─ WhatsApp admin    → Meta Cloud API    → notification_attempts
        │
        ▼
api/cron/retry.js (Vercel Cron) → relit les échecs → resendChannel()

Back-office : /admin (statique) → /api/admin/leads|test (Bearer ADMIN_TOKEN)
```

## Fichiers

| Chemin | Rôle |
|---|---|
| `api/leads.js` | Endpoint public de soumission |
| `api/_lib/config.js` | Lecture des variables d'environnement |
| `api/_lib/http.js` | Helpers HTTP, rate limiting, auth bearer |
| `api/_lib/validate.js` | Validation métier + anti-spam |
| `api/_lib/db.js` | Accès Supabase REST (PostgREST), stats, retry |
| `api/_lib/notify.js` | Templates + envois Resend / WhatsApp + journal |
| `api/admin/leads.js` | API back-office (liste, détail, PATCH, CSV, commentaire, renvoi) |
| `api/admin/test.js` | Test de connexion e-mail / WhatsApp |
| `api/cron/retry.js` | Reprise des notifications en échec |
| `admin/index.html` | Interface back-office (vanilla JS) |
| `supabase/schema.sql` | Tables `leads`, `notification_attempts`, `comments` |

## Choix technologiques

- **Pas de dépendance npm** : tout en JS vanilla + `fetch` natif (Node ≥ 18 sur Vercel). `package.json` uniquement pour `"type": "module"`.
- **Supabase via REST** : pas de SDK, appels HTTP directs avec la `service_role` key (bypass RLS, jamais côté client).
- **Resend** pour l'e-mail transactionnel (API REST simple, domaine authentifiable SPF/DKIM).
- **Meta WhatsApp Cloud API** pour les notifications WhatsApp proactives.
- **Vercel Cron** pour la reprise ; backoff par fréquence du cron + compteur de tentatives en base.

## Contrat de l'API publique

`POST /api/leads`
```json
{
  "form_type": "demo_request",
  "locale": "fr",
  "fields": { "name": "…", "company": "…", "email": "…", "phone": "…", "size": "…", "need": "…" },
  "page_url": "https://…", "referrer": "…", "user_agent": "…",
  "_ts": 1734…, "honeypot": "", "turnstile": ""
}
```
Réponse 200 : `{ ok: true, reference: "DF-XXXX-XXXXX", email_status, whatsapp_status }`.
Erreurs : 400 `{ error, code, fields? }` (`validation`, `too_fast`, `captcha`, `rate_limited`, `db_not_configured`).

## Cycle de vie d'une demande

`status` : `new → unread → in_progress → waiting → done | converted | rejected → archived`.
`email_status` / `whatsapp_status` / `ack_status` : `pending → sent | failed | skipped`, mis à jour à chaque tentative.
