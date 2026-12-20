# Guide de dépannage

## Le formulaire affiche une erreur côté visiteur

| Message | Cause | Action |
|---|---|---|
| « L'envoi a échoué… » | Réseau, API down, ou `SUPABASE_*` absent | Vérifier `vercel dev` / logs Vercel ; si `db_not_configured`, configurer Supabase |
| « Champs invalides » | Validation serveur (email/téléphone) | Normal — le frontend affiche déjà la validation de base |
| « Trop de soumissions » | Rate limit 5/10 min/IP | Attendre ou augmenter `rateLimit` dans `api/leads.js` |
| « Vérification anti-spam échouée » | Turnstile secret configuré mais widget absent/invalide | Ajouter `turnstileSiteKey` dans `assets/site.js` ou vider `TURNSTILE_SECRET` |

## La demande n'arrive pas par e-mail

1. `/admin` → ouvrir la demande → statut **E-mail** : `failed` ou `skipped` ?
2. `skipped` → `RESEND_API_KEY` ou `EMAIL_FROM` manquant, ou `ACK_EMAIL_ENABLED=false` pour l'accusé.
3. `failed` → cliquer l'historique : `detail` contient l'erreur Resend (ex. `domain not verified`, `rate limit`).
4. Vérifier Resend → Logs pour le statut de livraison réel.
5. Cliquer **Renvoyer e-mail** ou attendre le cron.

## WhatsApp ne notifie pas

- `whatsapp_status=skipped` → `WHATSAPP_ENABLED` ≠ `true` ou variables manquantes.
- `failed` avec `(#131047)` ou « re-engagement » → message hors fenêtre 24 h : il faut un **template approuvé** (voir CONFIGURATION_WHATSAPP.md).
- `failed` 401 → token expiré (les tokens temporaires durent 24 h : utiliser un System User token).

## Le cron ne relance rien

- `CRON_SECRET` défini dans Vercel ? Le cron envoie `Authorization: Bearer $CRON_SECRET` automatiquement.
- Plan Hobby : 1 exécution/jour max — la schedule `0 8 * * *` dans `vercel.json` est volontaire ; passer à `*/15 * * * *` sur Pro.
- Vérifier Vercel → Logs → onglet Cron.

## Le back-office ne se connecte pas

- `ADMIN_TOKEN` défini côté Vercel **et** identique à celui saisi ?
- 401 permanent → vide `sessionStorage` (`sessionStorage.clear()`) et reconnecter.

## Perte de données ?

Impossible par conception : la demande est écrite en base **avant** toute notification. Si `insertLead` échoue, le visiteur reçoit une erreur (pas de faux succès). Les notifications en échec sont conservées dans `notification_attempts` et retentées (max 5).
