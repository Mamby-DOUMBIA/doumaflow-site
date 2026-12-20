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
| `assets/site.css` | Styles responsives et présentation des captures produit |
| `assets/site.js` | Navigation, soumission du formulaire vers `/api/leads`, WhatsApp flottant |
| `api/` | Fonctions serverless : `leads`, `admin/*`, `cron/retry` |
| `admin/` | Centre de contacts et demandes (back-office protégé) |
| `supabase/schema.sql` | Schéma de la base de demandes |
| `robots.txt` | Autorise tous les crawlers + sitemap |
| `sitemap.xml` | Sitemap (1 URL pour l'instant — étendre avec les futures pages) |
| `vercel.json` | Headers de sécurité + cache |

## Configuration

Tout se passe dans le bloc `const SITE = {...}` en bas de `index.html` :

```js
const SITE = {
  appUrl: 'https://doumaflow-app.vercel.app',
  signupUrl: 'https://doumaflow-app.vercel.app/?mode=signup',
  waNumber: '',                    // '22370000000' → active WhatsApp + bouton flottant
  email: 'contact@doumaflow.com'
};
```

- **`waNumber`** : numéro WhatsApp au format international sans `+` ni espaces. Une fois renseigné, le formulaire de démo envoie via WhatsApp et le bouton flottant apparaît.
- **Analytics** : le script appelle `window.plausible('evenement')` si Plausible est chargé (ajouter le snippet dans `<head>` quand le compte existera).

## Déploiement

```bash
vercel deploy --prod
```

Ou connecter le repo GitHub à Vercel (import automatique à chaque push sur `main`).

## SEO

- Title/meta/OG/Twitter/Cannonical : dans `<head>` d'`index.html`
- JSON-LD : `SoftwareApplication` (offres tarifaires) + `Organization` + `FAQPage`
- Cibles : ERP Afrique, logiciel comptable SYSCOHADA, ERP Mali, gestion multi-entreprises
