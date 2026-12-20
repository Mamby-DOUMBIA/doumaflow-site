# Audit de sécurité initial — doumaflow-site

Date : 2026-12-20 · Périmètre : dépôt `Doumaflow-Site` + déploiement Vercel `doumaflow.vercel.app`
Référentiels : OWASP Top 10 (2021), OWASP ASVS 4.0, OWASP API Security Top 10 (2023)

> Aucune modification de production n'a été effectuée pendant l'audit.
> Aucune promesse de « sécurité absolue » : un site exposé sur Internet reste
> attaquable ; l'objectif est de réduire la surface et de détecter les incidents.

## 1. Architecture réelle

| Couche | Technologie | Exposition |
|---|---|---|
| Frontend | HTML/CSS/JS statique, 5 locales (fr/en/bm/zh/ar), zéro framework | Public, `doumaflow.vercel.app` |
| Backend | 4 fonctions serverless Vercel (Node ≥18, ESM, **zéro dépendance npm**) | `POST /api/leads`, `/api/admin/*`, `/api/cron/retry` |
| Base de données | Supabase PostgREST, `service_role` **uniquement côté serveur** | RLS activé, aucune policy publique |
| E-mail | Resend API | Sortant uniquement |
| WhatsApp | Meta Cloud API (optionnel) | Sortant uniquement |
| Anti-spam | Honeypot + délai minimal + rate limit + Turnstile (optionnel, non activé) | — |
| Back-office | `admin/index.html` statique + Bearer `ADMIN_TOKEN` | `/admin` (noindex) |
| Cron | Vercel Cron → `/api/cron/retry` (Bearer `CRON_SECRET`) | Quotidien 08:00 UTC |
| Hébergement | Vercel (projet `doumaflow`) | HTTPS/TLS géré par Vercel |
| Domaine | `doumaflow.com` | **NXDOMAIN — non configuré à ce jour** |

## 2. Points forts constatés (à conserver)

- **Zéro dépendance npm** : surface de supply-chain quasi nulle.
- Secrets 100 % côté serveur (`api/_lib/config.js`), `.env` gitignoré, aucun
  secret dans l'historique Git ni dans les bundles.
- RLS activé sur les 3 tables sans aucune policy → accès public impossible
  même si la clé anon fuitait.
- Validation serveur systématique (`validate.js`) : échappement des caractères
  de contrôle, whitelist `form_type`, honeypot à fausse acceptation.
- E-mails HTML entièrement échappés (`esc()` dans `notify.js`) ; objets
  `reply_to`/`to` jamais construits depuis la saisie visiteur.
- Rate limiting + body plafonné à 1 Mo + `no-store` sur les routes sensibles.
- `X-Robots-Tag: noindex` sur `/admin` et `/api` ; `robots.txt` propre.
- Fail-closed : `ADMIN_TOKEN`/`CRON_SECRET` non configurés → 401 systématique.

## 3. Constats — état AVANT correction

| # | Sévérité | Constat | Localisation |
|---|---|---|---|
| V1 | **Élevée** | Aucune Content-Security-Policy → toute XSS injectée aurait un impact maximal | `vercel.json` |
| V2 | **Élevée** | Scripts inline (`window.SITE_LANG`) et JS admin inline → incompatibles avec une CSP stricte, et surface DOM XSS inutile | 5× `index.html`, `admin/index.html` |
| V3 | **Élevée** | IP client prise à la **première** entrée `x-forwarded-for` → falsifiable par le client : contournement du rate limit et empoisonnement d'`ip_hash` | `api/_lib/http.js` |
| V4 | **Élevée** | Endpoints admin sans rate limiting → force brute possible sur `ADMIN_TOKEN`/`CRON_SECRET` | `api/admin/*`, `api/cron/retry.js` |
| V5 | **Élevée** | Paramètre `id` non validé avant interpolation dans les URLs PostgREST (`GET`/`PATCH`) → surface d'injection de filtres | `api/admin/leads.js`, `api/_lib/db.js` |
| V6 | **Élevée** | Export CSV sans protection anti-injection de formules Excel/Sheets (`=`,`+`,`-`,`@` en tête de cellule) | `api/admin/leads.js` |
| V7 | **Élevée** | Comparaison de jetons par `!==` (timing attack, faible en pratique mais évitable) | `api/admin/*`, `api/cron/retry.js` |
| V8 | **Élevée** | `IP_SALT` vide par défaut → `sha256(ip)` non salé, rainbow-tableable pour IPv4 | `api/leads.js` |
| V9 | **Moyenne** | Backend complet non commité/non déployé : la prod sert encore l'ancien site (formulaires en `mailto:`/`wa.me`, aucune capture serveur) | dépôt + Vercel |
| V10 | Moyenne | `Access-Control-Allow-Origin: *` émis par la plateforme Vercel sur les réponses | edge Vercel |
| V11 | Moyenne | Rate limiter en mémoire par instance serverless → inefficace si le trafic est réparti sur plusieurs instances | `api/_lib/http.js` |
| V12 | Faible | `innerHTML` dans l'admin — analysé : toutes les valeurs passent par `esc()` et les IDs sont des UUID ; reste fragile | `admin/index.html` |
| V13 | Faible | Jeton admin en `sessionStorage` (lisible par XSS) — atténué par CSP + pas de XSS connue | `admin/admin.js` |
| V14 | Faible | Turnstile non configuré (`TURNSTILE_SECRET`/`siteKey` vides) → une couche anti-bot manquante | env + `site.js` |
| V15 | Info | `limit`/`offset` non bornés proprement (`NaN` possible) | `api/_lib/db.js` |
| V16 | Info | Pas de MFA sur l'admin (mono-opérateur, jeton long aléatoire) | `/admin` |
| V17 | Info | Domaine `doumaflow.com` sans DNS → SPF/DKIM/DMARC non vérifiables ; alias `doumaflow.vercel.app` non protégé par domaine custom | DNS |
| V18 | Info | Pas de `security.txt`, pas de monitoring applicatif custom (logs Vercel seuls) | repo |

## 4. Corrections appliquées (code, non déployé)

Voir `PLAN_REMEDIATION.md` et les diffs : CSP + COOP, externalisation du JS
admin et de `SITE_LANG`, `clientIp` durci, `tokenEqual` (timing-safe),
rate limiting auth admin/cron, validation UUID + bornes `limit/offset`,
anti-injection CSV, sel IP de repli.

## 5. Reste à faire (hors code)

- Variables d'environnement Vercel à renseigner (voir `GESTION_SECRETS.md`).
- Commit + push (déclenche le déploiement) — **nécessite autorisation**.
- Activation Turnstile (recommandée) + configuration DNS `doumaflow.com`
  avec SPF/DKIM/DMARC chez l'hébergeur DNS.
- Tests de non-régression post-déploiement (voir `RAPPORT_TESTS_SECURITE.md`).
