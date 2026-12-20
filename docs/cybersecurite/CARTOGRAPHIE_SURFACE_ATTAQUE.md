# Cartographie de la surface d'attaque

## Endpoints exposés

| Route | Méthode | Auth | Entrées | Sorties |
|---|---|---|---|---|
| `/api/leads` | POST | Aucune (publique) | `form_type`, `locale`, `fields{}`, `page_url`, `referrer`, `_ts`, `honeypot`, `turnstile`, `user_agent` | `{ok, reference, email_status, whatsapp_status}` |
| `/api/admin/leads` | GET | Bearer `ADMIN_TOKEN` | `stats`, `id`, `format=csv`, `status`, `form_type`, `q`, `from`, `to`, `limit`, `offset` | leads, tentatives, commentaires, CSV, stats |
| `/api/admin/leads` | PATCH | Bearer | `id` + `{status, assignee, internal_notes}` | lead modifié |
| `/api/admin/leads` | POST | Bearer | `{action: comment\|resend, id, body\|channel}` | ok / résultat envoi |
| `/api/admin/test` | POST | Bearer | `{channel}` | statuts email/whatsapp |
| `/api/cron/retry` | GET/POST | Bearer `CRON_SECRET` | — | `{retried, results}` |
| `/admin` | GET | Page statique (token côté client) | jeton en sessionStorage | UI back-office |
| `/*` (5 locales) | GET | Aucune | — | HTML statique, `assets/site.js` |

## Flux de données sensibles

```
Visiteur ──POST /api/leads──▶ validate.js (whitelist, honeypot, _ts, Turnstile)
        ──▶ Supabase REST (service_role) ──▶ tables leads / notification_attempts / comments
        ──▶ notify.js ──▶ Resend (e-mail admin + accusé visiteur) / Meta WhatsApp
Admin    ──Bearer──▶ /api/admin/leads ──▶ lecture/maj leads, relances, CSV
Vercel Cron ──Bearer CRON_SECRET──▶ /api/cron/retry ──▶ relances auto
```

## Actifs à protéger

- Table `leads` : PII visiteurs (nom, entreprise, email, téléphone, message, `ip_hash`).
- `notification_attempts.detail` : extraits de réponses Resend/Meta (peuvent contenir des échos d'erreur).
- Secrets env : `SUPABASE_SERVICE_ROLE_KEY` (bypass RLS total), `RESEND_API_KEY`,
  `WHATSAPP_TOKEN`, `ADMIN_TOKEN`, `CRON_SECRET`, `TURNSTILE_SECRET`, `IP_SALT`.
- Compte Vercel (déploiement = exécution de code), compte Supabase (SQL editor),
  comptes Resend / Meta for Developers.

## Acteurs de menace pertinents

1. Botnet de spam formulaires → neutralisé par honeypot + `_ts` + rate limit + Turnstile (à activer).
2. Attaquant visant `ADMIN_TOKEN` → rate limit auth + token long aléatoire + timing-safe compare.
3. Vol de `service_role` → jamais exposée (pas de `NEXT_PUBLIC_`, pas de bundle) ; rotation documentée.
4. XSS sur le site → CSP stricte + pas d'`innerHTML` côté public + échappement systématique.
5. Reconnaissance DNS/domaine → `doumaflow.com` non déployé ; enum sous-domaines Vercel limitée.
