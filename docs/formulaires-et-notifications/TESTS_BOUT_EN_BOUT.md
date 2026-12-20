# Tests de bout en bout

## Tests unitaires exécutés (local, Node 26)

| Test | Résultat |
|---|---|
| `validateSubmission` — payload valide | ✅ accepté |
| email invalide | ✅ `code=validation`, `fields.email=invalid` |
| honeypot rempli | ✅ `silent` (faux 200, rien enregistré) |
| soumission < 1,5 s | ✅ `code=too_fast` |
| `POST /api/leads` sans `SUPABASE_*` | ✅ 400 `db_not_configured` (jamais de faux succès) |
| `/api/admin/leads` sans token / mauvais token | ✅ 401 |
| `node --check` sur les 9 fichiers api + site.js | ✅ syntaxe OK |

## Checklist E2E (à exécuter après configuration Vercel + Supabase + Resend)

Pour chaque formulaire (aujourd'hui : démo sur les 5 langues) :

1. Ouvrir la page, remplir, soumettre → vérifier `{"ok":true,"reference":"DF-…"}` dans l'onglet Réseau.
2. Vérifier la ligne dans Supabase `leads` (status `new`, `email_status`/`whatsapp_status`/`ack_status`).
3. Vérifier l'e-mail admin reçu (objet `[Demande de démonstration] …`) et l'accusé reçu par le visiteur.
4. Vérifier `/admin` : la demande apparaît, badge statuts corrects.
5. Cliquer **Renvoyer e-mail** → nouvelle ligne dans `notification_attempts`.
6. Exporter CSV → fichier cohérent.

## Cas d'erreur à tester

| Scénario | Attendu |
|---|---|
| Champ obligatoire vide / email invalide | 400 `validation`, message frontend, **champs conservés** |
| Double clic Envoyer | Un seul POST (bouton désactivé) |
| Soumission < 1,5 s après chargement | 400 `too_fast` |
| 6+ soumissions en 10 min même IP | 400 `rate_limited` |
| Honeypot rempli | 200 silencieux, **rien en base** |
| Resend indisponible/clé invalide | Demande **enregistrée**, `email_status=failed`, tentative journalisée, cron retente |
| WhatsApp non configuré | `whatsapp_status=skipped`, pas de blocage |
| ADMIN_TOKEN absent | `/api/admin/*` → 401 |
| Coupure réseau pendant l'envoi | Message d'erreur frontend, données conservées, réessai possible |
| Page mobile (375 px) | Formulaire et messages OK (CSS existant responsive) |

## Tests E2E exécutés (vercel dev + Supabase simulé + vrais appels Resend)

Environnement : `vercel dev` avec `SUPABASE_URL` pointant vers un mock PostgREST local, `ADMIN_TOKEN`/`CRON_SECRET` de test, `RESEND_API_KEY` réelle du poste.

| Scénario | Résultat |
|---|---|
| `POST /api/leads` payload valide | ✅ 200 `{ok:true, reference:"DF-…"}` |
| Persistance | ✅ ligne `leads` créée (UUID, statuts patchés après dispatch) |
| Journalisation | ✅ 3 lignes `notification_attempts` (email_admin, email_ack, whatsapp_admin) |
| E-mail admin | ⚠️ Resend a répondu **422/403 réels** (adresses de test non autorisées avec `onboarding@resend.dev`) → correctement journalisé `failed`, jamais de faux succès |
| WhatsApp désactivé | ✅ `skipped`, statut `whatsapp_status=skipped` |
| `GET /api/admin/leads` (Bearer) | ✅ liste + statuts FR |
| `GET /api/admin/leads?id=` | ✅ détail + tentatives + commentaires |
| `PATCH` statut + assignation | ✅ persisté |
| `POST action=comment` | ✅ commentaire inséré |
| `GET ?stats=1` | ✅ (les compteurs par statut dépendent du filtrage PostgREST réel — le mock ne filtrait pas les HEAD) |
| `/api/cron/retry` mauvais secret | ✅ 401 |
| `/api/cron/retry` bon secret | ✅ a retenté une tentative `failed` ancienne (`retried:1`) |

## Test E2E en PRODUCTION (2026-12-20)

Soumission réelle `POST https://doumaflow.vercel.app/api/leads` → référence `DF-MXVQPUO7-CC0G0` :

| Étape | Résultat |
|---|---|
| Réponse API | ✅ `{ok:true, reference, email_status:"sent"}` |
| Persistance Supabase | ✅ ligne `leads` (status `new`, UUID) |
| E-mail admin Resend | ✅ `sent`, HTTP 200, ID `01a29321-…` → foussenytraoreprof@gmail.com |
| Accusé visiteur | `skipped` (ACK_EMAIL_ENABLED=false — volontaire, mode test Resend) |
| WhatsApp | `skipped` (non configuré — pas encore de numéro) |
| Journal `notification_attempts` | ✅ 3 lignes avec statuts et détails |

Reste à confirmer : réception effective dans la boîte `foussenytraoreprof@gmail.com` et affichage dans `/admin`.

## Test auth back-office en PRODUCTION (2026-12-20)

| Étape | Résultat |
|---|---|
| `login` email+mdp (bootstrap 1er compte) | ✅ 200, token session + user |
| `me` / `stats` avec session | ✅ 200 |
| Login mot de passe erroné | ✅ 401 « Email ou mot de passe incorrect » |
| `change_password` actuel erroné | ✅ 401 |
| `change_password` correct | ✅ 200, révoque les autres sessions |
| Re-login nouveau mot de passe | ✅ 200 |
| `delete` mode `anonymize` | ✅ 200 (PII effacées, ligne conservée) |
| `delete` mode `purge` | ✅ 200 (cascade demandes + tentatives + commentaires) |
| `logout` puis appel API | ✅ session révoquée → 401 |

## Non vérifiable sans comptes externes

La réception réelle des e-mails/WhatsApp ne peut être confirmée qu'après configuration des comptes cibles — le code journalise le statut HTTP du fournisseur (`notification_attempts.http_status`, `detail`) et le bouton **Tester les connexions** vérifie la chaîne complète.
