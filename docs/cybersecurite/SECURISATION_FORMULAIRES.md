# Sécurisation des formulaires et données visiteurs

Un seul endpoint public : `POST /api/leads` (tous les formulaires du site :
démo, contact, devis, newsletter, support, partenariat, rappel, candidature).

## Défenses en couches (toutes côté serveur)

| Couche | Mécanisme | Efficacité |
|---|---|---|
| Honeypot | champ `site` invisible → fausse acceptation `200 {ok:true}` | Bots basiques |
| Délai minimal | `_ts` chargé avec la page ; soumission < 1,5 s rejetée | Bots rapides (contournable seul, compensé par les autres couches) |
| Validation stricte | `form_type` whitelist (8 types), `clean()` tronque + strip les caractères de contrôle, email/téléphone regex | Injection HTML dans les e-mails impossible |
| Rate limit | 5 soumissions / 10 min / IP (hashée) | Spam dilué |
| Turnstile | Cloudflare — **optionnel, non activé** (`TURNSTILE_SECRET` vide) | Bots avancés — à activer |
| Taille | body ≤ 1 Mo, champs ≤ 5 000 car., `extra` ≤ 60 clés | DoS applicatif |
| Anti double-envoi | bouton désactivé côté client + `reference` unique | UX, pas sécurité |

## Anti-relais de spam

- Les destinataires e-mail viennent **exclusivement** de la config serveur
  (`EMAIL_TO`, `EMAIL_TO_BY_FORM`) — jamais de la saisie.
- `reply_to` = `EMAIL_FROM` (config), pas l'email visiteur → impossible
  d'utiliser le site pour usurper l'expéditeur.
- L'accusé visiteur part vers `lead.email` validé par regex — un bot peut
  faire envoyer un accusé à un tiers (spam de faible volume, borné par le
  rate limit ; Turnstile le réduira encore).
- WhatsApp : message texte interne vers `WHATSAPP_TO` fixe — pas de relais.

## Intégrations e-mail / WhatsApp

- Resend : clé serveur, domaine expéditeur à authentifier (SPF/DKIM via Resend).
- Meta Cloud API : token + phone_id serveur ; `preview_url:false`.
- Chaque tentative est journalisée (`notification_attempts`) avec statut HTTP —
  pas de corps de réponse complet (fuite d'info limitée).

## Recommandation restante

Activer **Cloudflare Turnstile** : créer le site dans le dashboard Cloudflare
(gratuit), renseigner `TURNSTILE_SECRET` (env Vercel) et
`SITE.turnstileSiteKey` dans `assets/site.js` — le widget et la vérification
serveur sont déjà codés.
