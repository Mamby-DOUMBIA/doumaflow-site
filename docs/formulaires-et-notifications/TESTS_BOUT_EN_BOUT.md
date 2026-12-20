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

## Non vérifiable sans comptes externes

La réception réelle des e-mails/WhatsApp ne peut être confirmée qu'après configuration des comptes cibles — le code journalise le statut HTTP du fournisseur (`notification_attempts.http_status`, `detail`) et le bouton **Tester les connexions** vérifie la chaîne complète.
