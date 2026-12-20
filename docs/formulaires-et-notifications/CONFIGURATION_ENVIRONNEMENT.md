# Configuration environnement

## Variables (Vercel → Project → Settings → Environment Variables)

Copier `.env.example` et renseigner. **Ne jamais committer de `.env`** (déjà dans `.gitignore`).

| Variable | Obligatoire | Rôle |
|---|---|---|
| `SUPABASE_URL` | oui | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | oui | Clé service_role (bypass RLS) — **serveur uniquement** |
| `RESEND_API_KEY` | oui (e-mails) | Clé API Resend |
| `EMAIL_FROM` | oui | Expéditeur vérifié |
| `EMAIL_TO` | oui | Destinataires admin, CSV |
| `EMAIL_TO_BY_FORM` | non | JSON de routage par `form_type` |
| `ACK_EMAIL_ENABLED` | non | `true` par défaut |
| `WHATSAPP_ENABLED` / `WHATSAPP_TOKEN` / `WHATSAPP_PHONE_ID` / `WHATSAPP_TO` | non | Active le canal WhatsApp |
| `WHATSAPP_TEMPLATE` / `WHATSAPP_TEMPLATE_LANG` | non | Modèle approuvé Meta |
| `ADMIN_TOKEN` | oui (back-office) | Jeton Bearer — chaîne longue aléatoire |
| `TURNSTILE_SECRET` | non | Anti-bot Cloudflare (avec site key front) |
| `IP_SALT` | recommandé | Sel du hash IP |
| `CRON_SECRET` | oui (cron) | Secret Bearer pour `/api/cron/retry` |

## Checklist de mise en route

1. **Supabase** : créer un projet → SQL Editor → exécuter `supabase/schema.sql` → récupérer URL + `service_role` key (Settings → API).
2. **Resend** : compte + domaine vérifié (DNS) → clé API.
3. **Vercel** : ajouter toutes les variables → redéployer.
4. **Admin** : choisir `ADMIN_TOKEN` → ouvrir `/admin` → se connecter → **Tester les connexions**.
5. **Cron** : `CRON_SECRET` défini → Vercel Cron appelle automatiquement `/api/cron/retry` (schedule `0 8 * * *` dans `vercel.json` ; passer à `*/15 * * * *` sur plan Pro pour des reprises plus fréquentes).
6. **Turnstile (optionnel)** : créer un site Cloudflare Turnstile → mettre la *site key* dans `SITE.turnstileSiteKey` (`assets/site.js`) et le *secret* dans `TURNSTILE_SECRET`.

## Développement local

Les fonctions Vercel ne tournent pas avec un simple serveur statique. Pour tester en local :

```bash
npm i -g vercel   # ou utiliser le dashboard Vercel
vercel dev        # depuis la racine du projet, avec un .env.local
```

`.env.local` reprend les mêmes variables (Vercel CLI les charge automatiquement).
