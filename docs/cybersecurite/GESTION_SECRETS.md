# Gestion des secrets

## Inventaire (noms uniquement — jamais de valeurs dans ce document)

| Variable | Rôle | Où | Sensibilité |
|---|---|---|---|
| `SUPABASE_URL` | Endpoint PostgREST | Vercel env | Faible (publique par nature) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Bypass RLS total** | Vercel env uniquement | **Critique** |
| `RESEND_API_KEY` | Envoi e-mail | Vercel env | Haute |
| `EMAIL_FROM` / `EMAIL_TO` / `EMAIL_TO_BY_FORM` | Routage e-mail | Vercel env | Moyenne |
| `ACK_EMAIL_ENABLED` | Feature flag | Vercel env | Faible |
| `WHATSAPP_ENABLED/TOKEN/PHONE_ID/TO/TEMPLATE*` | Notifications WhatsApp | Vercel env | Haute (token Meta) |
| `ADMIN_TOKEN` | Back-office | Vercel env | **Critique** |
| `CRON_SECRET` | Cron Vercel | Vercel env | Haute |
| `TURNSTILE_SECRET` | Anti-spam | Vercel env | Moyenne |
| `TURNSTILE_SITE_KEY` (→ `SITE.turnstileSiteKey`) | Anti-spam | `assets/site.js` (publique par design) | Faible — clé publique Cloudflare |
| `IP_SALT` | Sel hash IP | Vercel env | Moyenne |

## Vérifications effectuées

- ✅ `.env` / `.env.*` gitignorés (`.env.example` seul versionné, sans valeurs).
- ✅ `git log --all` : aucun `.env` ni secret jamais commité.
- ✅ Grep `eyJ…`, `re_…`, `EAAG…`, hex longs : aucun secret réel dans le code
  ou la doc (que des placeholders).
- ✅ `service_role` jamais importée côté navigateur (pas de `VITE_`/`NEXT_PUBLIC_`).
- ✅ Bundles publics : `site.js` ne contient que `appUrl`, `waNumber`,
  `email` — données publiques par nature.
- ✅ Erreurs API : messages génériques ; le détail provider reste dans
  `notification_attempts.detail` (visible admin uniquement, tronqué 500 car.).

## Procédures

### Rotation (à effectuer immédiatement si compromission suspectée)
1. `ADMIN_TOKEN` : régénérer → Vercel env → redéployer (effet immédiat).
2. `SUPABASE_SERVICE_ROLE_KEY` : Supabase → Settings → API → rollback/rotate
   → mettre à jour Vercel → redéployer. **Attention** : la rotation invalide
   l'ancienne clé partout — vérifier qu'aucun autre service ne l'utilise.
3. `RESEND_API_KEY` / `WHATSAPP_TOKEN` : révoquer dans les dashboards,
   créer une nouvelle clé à permissions minimales.
4. `CRON_SECRET` : régénérer + redeployer (Vercel Cron envoie la valeur
   de la variable automatiquement).

### Hygiène
- Ne jamais coller de secrets dans les issues, PR, docs ou captures.
- Secrets de dev ≠ prod : utiliser des projets Supabase/Resend de test
  pour le pré-view si les volumes le justifient.
- Revue des accès : trimestres — qui a les accès Vercel/Supabase/Resend/Meta ?
- `IP_SALT` : toute modification invalide les `ip_hash` existants
  (corrélation anti-abus à reconstruire — acceptable, données non critiques).
