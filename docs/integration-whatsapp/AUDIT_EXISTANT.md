# Audit de l'existant — Intégration WhatsApp

Date : 2026-12-20

## Stack

Site vitrine **statique** (HTML/CSS/JS vanilla, aucun framework) déployé sur Vercel.
5 pages localisées : `index.html` (fr), `en/`, `bm/`, `zh/`, `ar/` — même structure, contenus traduits.
Assets partagés : `assets/site.css`, `assets/site.js`.

## Ce qui existait déjà

| Élément | État |
|---|---|
| Bouton WhatsApp flottant | `<a class="wa" id="wa" hidden>` en fin de page, affiché par `site.js`, lien `wa.me` avec message « demande de démo » uniquement |
| Numéro | `SITE.waNumber = '22383424547'` (+223 83 42 45 47) dans `assets/site.js` |
| Coordonnées | `#c-tel` / `#c-mail` renseignés par `site.js` dans la section Contact |
| Formulaire | `POST /api/leads` → Supabase + notifications (Resend, WhatsApp Cloud API côté serveur, déjà documenté dans `docs/formulaires-et-notifications/CONFIGURATION_WHATSAPP.md`) |
| Back-office | `/admin` protégé (voir `api/admin/leads.js`) |
| CSP | `script-src 'self'` → **aucun script inline ni tiers autorisé** ; tout le JS vit dans `assets/site.js` |

## Ce qui manquait

- Aucun panneau de contact / choix de motif.
- Messages préremplis non contextualisés (un seul message générique « démo »).
- Aucun lien WhatsApp dans le hero, les tarifs, la FAQ, le footer ou la navigation.
- Pas de « Continuer sur WhatsApp » depuis le formulaire.
- Le bouton flottant était un simple lien sans infobulle ni panneau.
- Aucun doc dédié à l'intégration WhatsApp côté visiteur.

## Contraintes prises en compte

- CSP stricte : le panneau de contact est **injecté par `assets/site.js`** (DOM API), pas de script inline.
- Pas de bibliothèque tierce : uniquement des liens `https://wa.me/<num>?text=…` officiels.
- Le numéro est public (affiché sur le site) : présent dans le HTML en fallback et dans `site.js`.
- Aucun secret côté frontend : les secrets WhatsApp Business restent dans les variables Vercel (`api/_lib/notify.js`).
