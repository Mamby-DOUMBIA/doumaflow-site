# DoumaFlow — Site vitrine

Site commercial statique de **DoumaFlow**, l'ERP SaaS pour les entreprises africaines (SYSCOHADA, OHADA/UEMOA).

## Stack

HTML/CSS/JS vanilla — aucun build, aucun framework. Déployé sur Vercel.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page unique complète (hero, fonctionnalités, solutions, secteurs, tarifs, FAQ, contact, légal) |
| `robots.txt` | Autorise tous les crawlers + sitemap |
| `sitemap.xml` | Sitemap (1 URL pour l'instant — étendre avec les futures pages) |
| `vercel.json` | Headers de sécurité + cache |

## Configuration

Tout se passe dans le bloc `const SITE = {...}` en bas de `index.html` :

```js
const SITE = {
  appUrl: 'https://pme-financial-mgr.vercel.app',
  signupUrl: 'https://pme-financial-mgr.vercel.app/?mode=signup',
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
