# Rapport final — Sécurisation de la landing page DoumaFlow

Date : 2026-12-20 · Périmètre : `Doumaflow-Site` (statique + serverless Vercel + Supabase + Resend + WhatsApp)

## Synthèse exécutive

| Domaine | État initial | Corrections | État final | Risque résiduel |
|---|---|---|---|---|
| Frontend | Pas de CSP, scripts inline | CSP stricte + JS externalisé | ✅ Durci | Faible |
| Backend/API | IP spoofable, IDs non validés, tokens `!==` | `clientIp`/`tokenEqual`/UUID/bornes | ✅ Durci | Faible |
| Formulaires | Bon design, Turnstile off | Inchangé + doc activation | ✅ Correct | Moyen (sans Turnstile) |
| Authentification | Jeton statique, pas de rate limit | Timing-safe + 10 échecs/10 min | ✅ Correct | Faible (pas de MFA) |
| Secrets | Aucun exposé (vérifié git+bundles) | Sel IP de repli | ✅ Correct | Faible |
| Hébergement | Headers partiels, domaine absent | CSP+COOP ajoutés | ⚠️ Partiel | Domaine/DNS à configurer |
| Base de données | RLS total, zéro policy | + validation UUID côté API | ✅ Excellent | Faible |
| Dépendances | **Zéro npm** | — | ✅ Excellent | Nul |
| Sauvegardes | Non documentées | Procédure + cibles RPO/RTO | ⚠️ À exécuter | Moyen jusqu'au 1er export testé |

## Compteurs

- **Vulnérabilités identifiées** : 18 (9 élevées, 4 moyennes, 3 faibles, 2 info)
- **Corrigées dans le code** : 9 (V1–V8, V15)
- **Documentées avec mesures compensatoires** : 5 (V9–V11, V13, V16)
- **Actions manuelles restantes** : 4 (V9 déploiement+env, V14 Turnstile, V17 DNS, V18 monitoring)
- **Tests** : 22 exécutés — 18 ✅, 1 ⚠️ (backend non déployé), 3 ⏳ post-déploiement ; **0 échec**

## Niveau de risque résiduel : **FAIBLE→MOYEN**

Une fois déployé avec les variables d'environnement, la surface restante est :
rate limiter par instance (contournable à grande échelle → Turnstile),
mono-jeton admin sans MFA (acceptable mono-opérateur), domaine non branché,
sauvegardes à automatiser.

## Configurations externes restantes

**Configuré le 2026-12-20** (variables Vercel production + Supabase projet
`vlirednvxgbwnktuekcg` — tables `leads`/`notification_attempts`/`comments`
créées, RLS total) :

| Action | État |
|---|---|
| Variables env Vercel (10 vars) | ✅ faites via `vercel env add` + redéploiement |
| `ADMIN_TOKEN` / `CRON_SECRET` / `IP_SALT` | ✅ générés (32 octets base64url) — **à conserver hors dépôt** |
| `RESEND_API_KEY` | ✅ existante — **domaine non vérifié** : expéditeur `onboarding@resend.dev`, notifications admin → `mdoumbiapromail@gmail.com` (seule adresse autorisée par Resend sans domaine vérifié) |
| `ACK_EMAIL_ENABLED` | ✅ `false` — les accusés visiteurs échoueraient tant qu'aucun domaine expéditeur n'est vérifié |
| `WHATSAPP_ENABLED` | ✅ `false` — token Meta non fourni |
| Test E2E | ✅ lead réel créé + e-mail admin `sent` + PATCH/comment/CSV/stats admin OK + 401 sans jeton |

**Reste à faire** :

| Action | Où | Bloquant ? |
|---|---|---|
| Domaine expéditeur Resend vérifié (`doumaflow.com` ou autre domaine contrôlé) → alors `EMAIL_FROM`/@domaine + `EMAIL_TO` métier + `ACK_EMAIL_ENABLED=true` | Resend → Domains + DNS | Pour les accusés visiteurs et une adresse pro |
| Cloudflare Turnstile (gratuit) | dashboard CF + `site.js` + `TURNSTILE_SECRET` | Non (recommandé) |
| DNS `doumaflow.com` + SPF/DKIM/DMARC | registrar | Pour le domaine custom |
| 2FA comptes Vercel/Supabase/Resend/Meta | dashboards | **Fortement recommandé** |
| Alertes Vercel + monitoring externe | dashboards | Recommandé |
| Export SQL mensuel testé | procédure `SAUVEGARDES_*` | Recommandé |

## Coûts

- **0 €** pour l'existant : Vercel Hobby, Supabase Free, Turnstile gratuit,
  Resend free tier (100 e-mails/j), Meta WhatsApp (tarifs Meta), UptimeRobot gratuit.
- Optionnel : Vercel Pro (~20 $/mois) si WAF/rate-limit plateforme souhaité.

## Recommandations de maintenance

- **Hebdo** : revue des logs Vercel (5xx, 401 admin).
- **Mensuel** : export SQL Supabase + test de restauration ; requête SQL
  de détection de pics `ip_hash`.
- **Trimestriel** : rotation `ADMIN_TOKEN` + revue des accès comptes ;
  `node --check api/` après toute modif ; audit des nouveaux endpoints.
- **À chaque déploiement** : rejouer `RAPPORT_TESTS_SECURITE.md` § post-déploiement.

## Prochaine date d'audit recommandée

**2027-03-20** (3 mois) ou avant : ajout d'un endpoint, nouvelle intégration,
mise à jour Vercel/Node, branchement du domaine `doumaflow.com`, ou
passage à plusieurs opérateurs admin (→ MFA/Supabase Auth).

## Rappel méthodologique

Ce rapport ne constitue pas une garantie de sécurité absolue. Les scanners
automatiques (ZAP, etc.) restent recommandés en complément sur un
environnement de préproduction après le premier déploiement du backend.
