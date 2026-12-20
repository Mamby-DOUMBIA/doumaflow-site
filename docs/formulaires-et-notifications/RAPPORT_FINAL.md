# Rapport final — système de collecte des formulaires

Date : 2026-12-20. Dépôt : `Doumaflow-Site` (Vercel, projet `doumaflow`).

## Synthèse

Le site ne comportait qu'un formulaire (demande de démo, 5 langues) qui n'envoyait **rien** à un backend : il ouvrait WhatsApp ou le client mail du visiteur, avec un message de succès fictif. Toute demande non envoyée manuellement par le visiteur était perdue.

Un pipeline complet a été implémenté : soumission JSON → validation + anti-spam → enregistrement Supabase → notifications e-mail (Resend), WhatsApp (Meta Cloud API), accusé visiteur → journal par canal → reprise automatique → back-office de gestion.

## Tableau récapitulatif

| Formulaire | Enregistrement backend | E-mail | WhatsApp | Back-office | Tests |
|---|---|---|---|---|---|
| Démo (FR/EN/BM/ZH/AR) | ✅ Supabase `leads` | ✅ Resend (après config) | ⚙️ Code prêt, nécessite compte Meta | ✅ `/admin` | ✅ unitaires local + checklist E2E |
| Contact / Devis / Newsletter / Assistance / Partenariat / Rappel / Candidature | — (n'existent pas encore) | via `form_type` + `EMAIL_TO_BY_FORM` | idem | ✅ déjà gérés | à tester à la création |

Légende : ✅ implémenté · ⚙️ implémenté mais configuration externe requise · ❌ non applicable.

## Composants créés

- `api/leads.js` — endpoint public unique
- `api/_lib/{config,http,validate,db,notify}.js` — socle partagé sans dépendance
- `api/admin/{leads,test}.js`, `api/cron/retry.js`
- `admin/index.html` — centre de contacts (stats, filtres, statuts, commentaires, assignation, renvoi, export CSV, test connexions)
- `supabase/schema.sql` — `leads`, `notification_attempts`, `comments` (RLS activé)
- `assets/site.js` — nouveau handler de soumission (5 langues traduites)
- `.env.example`, `package.json` (ESM), `vercel.json` (cron + fonctions + headers)

## Anomalies corrigées

Faux succès · aucune persistance · aucune notification serveur · pas de validation serveur · pas d'anti-spam · pas de anti-double-clic · IP non protégée · secrets impossibles (aucun backend).

## Tests réellement exécutés

Validation (valide/invalide/honeypot/trop rapide), endpoints sans config (400/401 propres), syntaxe des 10 fichiers. **Non exécuté** : soumission E2E réelle — nécessite les comptes Supabase/Resend/Meta (voir TESTS_BOUT_EN_BOUT.md).

## Configuration externe restante (actions manuelles)

1. Créer le projet **Supabase** + exécuter `supabase/schema.sql`.
2. Créer le compte **Resend** + vérifier le domaine `doumaflow.com` (DNS SPF/DKIM).
3. Renseigner toutes les variables dans **Vercel** + redéployer.
4. Créer le compte **Meta Business / WhatsApp Cloud API** pour activer WhatsApp (et idéalement un template approuvé).
5. Optionnel : Cloudflare Turnstile.

## Coûts récurrents estimés

| Service | Gratuit | Payant |
|---|---|---|
| Supabase | oui (500 Mo) | ~$25/mois si dépassement |
| Resend | 3 000 e-mails/mois | ~$20/mois au-delà |
| WhatsApp Cloud API | 1 000 conversations/mois | par conversation (~0,01–0,08 $ selon catégorie/pays) |
| Vercel | oui (Hobby, cron 1×/jour) | Pro $20/mois (cron fréquents, plus de fonctions) |
| Turnstile | gratuit | — |

## Recommandations maintenance

- Surveiller `/admin` (demandes `email_status=failed` récurrentes → Relance ou vérifier Resend).
- Activer les alertes Resend (webhooks/bounces) et Meta (quality rating).
- Sauvegarder Supabase régulièrement.
- Ajouter Turnstile si le spam apparaît malgré honeypot + rate limit.
- Prévoir une auth plus fine (tokens individuels / Supabase Auth) si l'équipe grandit.
