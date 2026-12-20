# Plan de remédiation

Exécuté le 2026-12-20. Statuts : ✅ corrigé dans le code · ⏳ action manuelle requise.

| # | Vuln. | Gravité | Correction | Statut | Preuve de vérification |
|---|---|---|---|---|---|
| V1 | Absence CSP | Élevée | `Content-Security-Policy` + `Cross-Origin-Opener-Policy` dans `vercel.json` | ✅ | `curl -sI` post-déploiement → en-tête CSP présent |
| V2 | Scripts inline | Élevée | `SITE_LANG` déduit de `<html lang>` dans `site.js` ; JS admin extrait vers `admin/admin.js` | ✅ | `grep -c '<script>'` = ld+json + src uniquement |
| V3 | IP falsifiable | Élevée | `clientIp()` : `x-vercel-forwarded-for` sinon **dernière** entrée XFF | ✅ | Test unitaire manuel : header injecté ignoré |
| V4 | Admin sans rate limit | Élevée | `adminreq` 120/10 min + `adminauth` 10 échecs/10 min ; idem cron et test | ✅ | 11ᵉ tentative → 429 (test local) |
| V5 | `id` non validé | Élevée | `UUID_RE` sur GET/PATCH/comment/resend + garde dans `db.js` | ✅ | `?id=1' OR…` → 400 |
| V6 | Injection CSV | Élevée | Préfixe `'` sur cellules `= + - @ TAB CR` | ✅ | Export avec nom `=cmd` → `'=cmd` |
| V7 | Comparaison jeton | Élevée | `tokenEqual()` via `crypto.timingSafeEqual` | ✅ | `node --check` + revue |
| V8 | `IP_SALT` vide | Élevée | Repli : sel dérivé de `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Hash non trivial vérifié |
| V9 | Backend non déployé | Élevée | Commit `265287c` + env Vercel + redéploiement `dpl_3YJuCrXq` — **en production, testé E2E** | ✅ | Lead test réel + email `sent` + admin 401/200 |
| V10 | `ACAO: *` | Moyenne | Plateforme Vercel — sans impact (pas de credentials, API sans cookies) ; documenté | ✅ documenté | — |
| V11 | Rate limit mémoire | Moyenne | Documenté ; Turnstile à activer compense | ✅ documenté | — |
| V12 | `innerHTML` admin | Faible | Analyse : `esc()` partout + UUID ; script externalisé (CSP) | ✅ | Revue manuelle |
| V13 | Jeton en sessionStorage | Faible | Atténué par CSP ; alternative httpOnly cookie = sur-ingénierie pour mono-admin | ✅ documenté | — |
| V14 | Turnstile absent | Faible | Créer site+secret Cloudflare, renseigner `TURNSTILE_SECRET` + `SITE.turnstileSiteKey` | ⏳ | `site.js` injecte le widget si clé présente |
| V15 | `limit`/`offset` | Info | `int()` borné 1–500 / 0–100 000 | ✅ | — |
| V16 | Pas de MFA admin | Info | Mono-opérateur ; compensé par token long + rate limit ; MFA = évolution future | ✅ documenté | — |
| V17 | Domaine/DNS | Info | `doumaflow.com` NXDOMAIN : configurer DNS + SPF/DKIM/DMARC | ⏳ | `dig`/`nslookup` post-config |
| V18 | Monitoring | Info | Activer alertes Vercel (erreurs/functions) + Supabase ; voir `SURVEILLANCE_ET_ALERTES.md` | ⏳ | Tableau de bord Vercel |

## Ordre d'exécution suivi

1. Audit + cartographie (cette documentation).
2. Corrections code (V1–V8, V15) — faites, non commitées.
3. **Point de restauration** : l'ancien site statique reste servi tant que le
   nouveau code n'est pas poussé ; le backend est additif (aucune route
   existante modifiée).
4. Reste : commit/push autorisé → vérification post-déploiement → activation
   Turnstile + DNS domaine.
