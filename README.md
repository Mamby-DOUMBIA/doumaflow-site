# DoumaFlow — Site vitrine

Site commercial statique de **DoumaFlow**, l'ERP SaaS pour les entreprises africaines (SYSCOHADA, OHADA/UEMOA).

## Stack

HTML/CSS/JS vanilla + **fonctions serverless Vercel** (`api/`) — aucun build, aucun framework npm. Déployé sur Vercel.

## Formulaires & notifications

Le formulaire de démonstration (5 langues) envoie ses données à `POST /api/leads` :
validation serveur → enregistrement Supabase → notifications e-mail (Resend), WhatsApp (Meta Cloud API) et accusé de réception visiteur. Back-office : `/admin`.

Configuration : copier `.env.example` → variables d'environnement Vercel. Schéma DB : `supabase/schema.sql`. Documentation complète : `docs/formulaires-et-notifications/`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique complète (hero, fonctionnalités, solutions, secteurs, tarifs, FAQ, contact, légal) |
| `en/`, `bm/`, `zh/`, `ar/` | Versions anglaise, bambara, chinoise et arabe |
| `assets/app-*.webp` | Captures de démonstration avec sidebar réduit en rail d'icônes; devis et facture A4 complets, reçu thermique 80 mm. Coordonnées et identifiants masqués, données fictives |
| `assets/site.css` | Styles responsives, thèmes clair/sombre et polices localisées arabe/chinois |
| `assets/theme-init.js` | Applique le thème choisi avant le premier rendu, avec repli sur la préférence système |
| `assets/site.js` | Navigation, thèmes, tarifs, formulaire vers `/api/leads`, WhatsApp et CTA |
| `api/` | Fonctions serverless : `leads`, `admin/*`, `cron/retry` |
| `admin/` | Centre de contacts et demandes (back-office protégé) |
| `supabase/schema.sql` | Schéma de la base de demandes |
| `robots.txt` | Autorise tous les crawlers + sitemap |
| `sitemap.xml` | Sitemap (1 URL pour l'instant — étendre avec les futures pages) |
| `vercel.json` | Headers de sécurité + cache |

## Configuration

La configuration du site est centralisée dans le bloc `const SITE = {...}` en haut de `assets/site.js` :

```js
const SITE = {
  appUrl: 'https://doumaflow-app.vercel.app',
  signupUrl: 'https://doumaflow-app.vercel.app/?mode=signup',
  waNumber: '22383424547',      // WhatsApp au format international sans '+' ni espaces
  whatsapp: { enabled: true, position: 'bottom-right' },
  email: 'contact@doumaflow.com',
  turnstileSiteKey: ''
};
```

- **`waNumber`** : numéro WhatsApp professionnel. S'il est vide ou invalide, tout le dispositif WhatsApp (bouton flottant, panneau, liens contextuels) est désactivé proprement.
- **`whatsapp.enabled` / `position`** : activation et position du bouton flottant.
- **Analytics** : le script appelle `window.plausible('evenement')` si Plausible est chargé (ajouter le snippet dans `<head>` quand le compte existera).
- Après une modification des assets CSS/JS, incrémenter leurs paramètres `?v=` dans les cinq pages HTML (`/`, `/en/`, `/bm/`, `/zh/`, `/ar/`) pour invalider le cache.

### WhatsApp

Bouton flottant + panneau de contact avec 8 motifs contextualisés (liens officiels `wa.me`, messages préremplis traduits en 5 langues) + accès dans le hero, les tarifs, la FAQ, le formulaire et le footer. Documentation complète : `docs/integration-whatsapp/`.

## Déploiement

```bash
vercel deploy --prod
```

Ou connecter le repo GitHub à Vercel (import automatique à chaque push sur `main`).

## SEO

- Title/meta/OG/Twitter/Cannonical : dans `<head>` d'`index.html`
- JSON-LD : `SoftwareApplication` (offres tarifaires) + `Organization` + `FAQPage`
- Cibles : ERP Afrique, logiciel comptable SYSCOHADA, ERP Mali, gestion multi-entreprises
