# Sécurisation de l'infrastructure (Vercel, DNS, domaine)

## État constaté (2026-12-20)

| Contrôle | Résultat |
|---|---|
| HTTPS | ✅ `http://` → 308 HTTPS ; HSTS `max-age=63072000; includeSubDomains; preload` (ajouté par Vercel) |
| En-têtes | ✅ nosniff, DENY, Referrer-Policy, Permissions-Policy + **CSP/COOP ajoutés** |
| Certificat TLS | ✅ géré/renouvelé automatiquement par Vercel |
| Domaine `doumaflow.com` | ❌ **NXDOMAIN** — le domaine n'est pas encore branché ; le site vit sur `doumaflow.vercel.app` |
| `doumaflow-app.vercel.app` | ✅ cible des liens « Se connecter » (application ERP) |
| WAF / DDoS | ⚠️ protection edge basique Vercel (non contractuelle) ; **pas de WAF configuré** — ne pas prétendre le contraire |
| Rate limiting plateforme | ✅ Vercel applique ses propres limites (bonus, non configurable sans plan) |

## Actions manuelles requises

### 1. Domaine `doumaflow.com`
1. Configurer le DNS chez le registrar (enregistrements A/CNAME fournis par Vercel → Settings → Domains).
2. Activer HTTPS automatiquement (Vercel gère le certificat).
3. Ajouter une **redirection** `doumaflow.vercel.app` → `doumaflow.com` (ou accepter les deux — les cookies ne sont pas utilisés, impact faible).

### 2. E-mails depuis le domaine (SPF/DKIM/DMARC)
Indispensable si `EMAIL_FROM` doit passer en `@doumaflow.com` :
1. **SPF** : chez Resend → Domain → ajouter les enregistrements TXT fournis.
2. **DKIM** : idem (clé publique TXT chez le DNS).
3. **DMARC** : `v=DMARC1; p=quarantine; rua=mailto:postmaster@doumaflow.com`
   (commencer en `p=none` 2 semaines pour observer, puis durcir).
4. Vérifier avec `dig TXT doumaflow.com` / Resend dashboard « Verified ».

### 3. Projet Vercel
- Settings → Environment Variables : renseigner toutes les variables de
  `GESTION_SECRETS.md` (Production + Preview si besoin).
- Settings → Deployment Protection : évaluer **Vercel Authentication** sur
  `/admin` (couche supplémentaire avant même l'API) — optionnel.
- Settings → Functions : `maxDuration` déjà 30 s.
- Cron : la route `/api/cron/retry` est protégée par `CRON_SECRET` ;
  Vercel injecte automatiquement `Authorization: Bearer $CRON_SECRET`
  si la variable porte ce nom — vérifier la convention Vercel Cron.

### 4. Accès aux comptes
- Vercel : activer la **2FA** sur le compte (obligatoire — un accès Vercel
  = exécution de code en prod).
- Supabase : 2FA + project API keys : la `service_role` ne doit vivre que
  dans les env Vercel ; la `anon` key peut rester publique (RLS protège).
- Resend / Meta : restreindre les clés (IP allowlist si possible), rotation
  trimestrielle.

## Surface réseau résiduelle

- `*.vercel.app` reste joignable même après branchement du domaine → si le
  canonique passe par `doumaflow.com`, ajouter une redirection Vercel
  domaine→domaine pour éviter le duplicate content et la double surface.
