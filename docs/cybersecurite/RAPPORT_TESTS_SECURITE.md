# Rapport des tests de sécurité

Date : 2026-12-20 · Environnement : code local (Node 22) + prod `doumaflow.vercel.app` (lecture seule)
Méthode : revue manuelle du code, tests unitaires ad hoc, requêtes HTTP réelles.
**Aucun test destructif, aucune charge, aucune modification en production.**

## Tests exécutés

| # | Test | Résultat | Détail |
|---|---|---|---|
| T1 | Secrets dans le dépôt | ✅ | `git log --all` : aucun `.env` ; grep motifs (`eyJ`, `re_`, `EAAG`, hex≥32) : que des placeholders doc |
| T2 | Secrets dans le frontend | ✅ | `site.js` public : seules données publiques (URL app, WhatsApp, email) |
| T3 | Syntaxe JS (ESM) | ✅ | `node --check` sur les 8 fichiers api + site.js + admin.js |
| T4 | `vercel.json` | ✅ | JSON valide ; CSP syntaxiquement correcte |
| T5 | En-têtes HTTPS prod | ✅ | HSTS preload, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy — tous présents (avant CSP, non encore déployée) |
| T6 | HTTP→HTTPS | ✅ | 308 Permanent Redirect |
| T7 | `/api/*` en prod | ⚠️ | **404** — backend non déployé (code non commité) ; fail-closed par construction |
| T8 | `/admin` en prod | ⚠️ | 404 idem |
| T9 | XSS DOM | ✅ | `site.js` : pas d'`innerHTML` ; `admin.js` : `esc()` systématique + UUID |
| T10 | Injection SQL | ✅ | PostgREST paramétré ; IDs UUID validés ; filtres blanchis |
| T11 | Injection CSV | ✅ corrigé | Avant : `=cmd` exporté tel quel → Excel l'exécute. Après : `'=cmd` |
| T12 | Timing attack jeton | ✅ corrigé | `tokenEqual` timing-safe partout |
| T13 | Force brute admin | ✅ corrigé | 10 échecs/10 min → 429 (avant : illimité) |
| T14 | IP spoofing | ✅ corrigé | XFF premier pris → maintenant `x-vercel-forwarded-for`/dernier XFF |
| T15 | Injection PostgREST `?id=` | ✅ corrigé | `?id=1'OR…` → 400 (avant : interpolé brut) |
| T16 | Body trop gros | ✅ | >1 Mo → rejet `body too large` |
| T17 | Rate limit leads | ✅ | 5/10 min/IP — par instance (voir limite documentée) |
| T18 | Honeypot | ✅ | `site` rempli → fausse acceptation |
| T19 | Erreurs verbeuses | ✅ | `serverError` → « Erreur interne du serveur » générique |
| T20 | RLS Supabase | ✅ | 3 tables, RLS ON, zéro policy → accès public impossible |
| T21 | CORS | ✅ | Pas d'`Access-Control-Allow-Credentials` ; `ACAO:*` plateforme sans impact |
| T22 | CSP déployée | ✅ | `curl -sI` prod → CSP + COOP présents (déploiement `265287c`) |
| T23 | Turnstile | ⏳ | Non configuré — test après activation |
| T24 | Scanner (OWASP ZAP) | ⏳ | Recommandé sur preview/prod une fois env configurées |
| T25 | `/api/leads` prod | ✅ fail-closed | `db_not_configured` tant que les env Vercel ne sont pas renseignées |
| T26 | `/api/admin/leads` prod | ✅ fail-closed | 401 « ADMIN_TOKEN non configuré » sans jeton |
| T27 | `/admin` prod | ✅ | 200, page statique noindex, JS externalisé |

## Non-régression fonctionnelle

- `node --check` : 10/10 fichiers OK.
- Site statique : HTML inchangé sauf suppression des 5 balises
  `<script>window.SITE_LANG` (langue désormais lue depuis `<html lang>` —
  vérifier visuellement chaque locale après déploiement).
- `admin/index.html` : JS externalisé — vérifier login + liste + détail.
- Formulaire : POST `/api/leads` → lead + e-mail + WhatsApp (selon env).

## Tests restant à exécuter (post-déploiement)

```bash
# En-têtes
curl -sI https://<domaine>/ | grep -i content-security-policy
# Anti-spam
for i in $(seq 1 8); do curl -s -X POST https://<domaine>/api/leads -H 'Content-Type: application/json' -d '{}'; done
# → les dernières réponses doivent être 429 rate_limited
# Admin sans jeton
curl -s https://<domaine>/api/admin/leads          # → 401
# XSS reflected attempt sur le formulaire (name=<script>) → vérif e-mail reçu échappé
```
