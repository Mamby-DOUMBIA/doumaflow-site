# Évolutions — WhatsApp Business

## Niveaux d'intégration (rappel)

| Niveau | Description | État |
|---|---|---|
| 1 | Liens `wa.me` avec messages préremplis | ✅ **Implémenté** |
| 2 | Widget « préparateur de message » | ✅ Implémenté (= panneau de motifs) |
| 3 | WhatsApp Business Platform / Cloud API : conversations gérées dans le site | ❌ Non implémenté |

## Niveau 3 — prérequis

1. **Compte Meta Business** vérifié (https://business.facebook.com).
2. **App Meta for Developers** avec produit WhatsApp
   (https://developers.facebook.com) — voir
   `docs/formulaires-et-notifications/CONFIGURATION_WHATSAPP.md` qui documente
   déjà la partie **notifications sortantes** (envoyer des messages depuis le site).
3. Un **numéro dédié** WhatsApp Business (le numéro peut devoir migrer depuis
   l'app WhatsApp classique ou utiliser un second numéro).
4. Variables Vercel : `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TO`,
   `WHATSAPP_ENABLED=true` (+ template approuvé pour hors fenêtre 24 h).

## Ce qui deviendrait possible

- Boîte de réception unifiée (site + app WhatsApp Business).
- Notifications automatiques au visiteur (accusé de réception, suivi de devis)
  via templates Meta approuvés.
- Routage commercial / support, attribution des conversations, CRM.
- Mesure des conversions (clic → conversation → lead).

## Architecture déjà compatible

- Le backend `api/` a déjà `api/_lib/notify.js → sendWhatsApp` (Cloud API sortante).
- Une future API de réception (webhooks Meta → endpoint `api/whatsapp/webhook`
  avec vérification `hub.verify_token` / signature `X-Hub-Signature-256`)
  pourrait alimenter Supabase et le back-office `/admin` existant.
- Le panneau frontend resterait identique : il prépare le premier message
  que le visiteur envoie lui-même — conforme aux règles WhatsApp
  (pas de messages non sollicités sans opt-in).

## Règles à respecter

- Ne jamais envoyer de messages marketing non sollicités (politique Meta).
- Les templates hors fenêtre 24 h doivent être approuvés par Meta.
- Ne pas collecter de données personnelles dans les URLs `wa.me` au-delà du
  nécessaire (déjà le cas : seuls nom/entreprise/besoin du formulaire,
  fournis volontairement par le visiteur).
