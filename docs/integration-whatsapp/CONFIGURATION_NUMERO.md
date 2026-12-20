# Configuration du numéro WhatsApp

## Numéro actuel

| Paramètre | Valeur |
|---|---|
| Pays | Mali |
| Indicatif | +223 |
| Numéro | 83 42 45 47 |
| Format `wa.me` | `22383424547` |
| Lien de base | `https://wa.me/22383424547` |

Le numéro est **professionnel et déjà public** sur le site (section Contact,
mentions légales, confidentialité). Il apparaît dans :

- `assets/site.js` → `SITE.waNumber` (source de vérité pour tous les liens générés)
- Les `href` de fallback dans les 5 pages HTML (utiles sans JavaScript)

## Modifier le numéro

1. Éditer `SITE.waNumber` dans `assets/site.js` : chiffres uniquement,
   format international **sans `+`, espaces ni tirets** (ex. `223XXXXXXXX`).
   Le code valide le format `^\d{8,15}$` ; un numéro invalide désactive tout
   le dispositif proprement.
2. Remplacer `22383424547` dans les `href="https://wa.me/…"` des 5 pages
   (fallback no-JS) — ou laisser tel quel si le numéro ne change pas.
3. Mettre à jour l'affichage `#c-tel` : il est généré automatiquement depuis
   `waNumber` (formatage `+223 83 42 45 47`).
4. Si le numéro sert aussi aux notifications serveur, aligner
   `WHATSAPP_TO` dans les variables Vercel (voir
   `docs/formulaires-et-notifications/CONFIGURATION_WHATSAPP.md`).

## Paramètres centralisés (`assets/site.js`)

```js
const SITE = {
  waNumber: '22383424547',
  whatsapp: {
    enabled: true,            // false → FAB masqué, data-wa inertes (liens de base conservés)
    position: 'bottom-right'  // 'bottom-right' | 'bottom-left'
  },
  ...
};
```

- `enabled: false` : le FAB reste caché et `#wa-form` n'est pas enrichi ;
  les ancres `data-wa` gardent leur href `wa.me` simple (dégradaison propre).
- `position: 'bottom-left'` : déplace FAB et panneau à gauche (classes `.left`).

## Numéros distincts commercial / support

Non implémenté (un seul canal pro). Pour l'ajouter : dupliquer le bloc
`whatsapp` en `whatsappCommercial` / `whatsappSupport` et router les motifs
`quote`/`demo`/`pricing`/`partnership` vers l'un, `support` vers l'autre
dans `waMessage()`. Aucun secret n'est nécessaire : les numéros sont publics.

## WhatsApp Business

Le numéro peut être enregistré dans **WhatsApp Business** (application) pour
gagner : catalogue, message d'accueil, réponses rapides. Cela ne change rien
au code — `wa.me` fonctionne à l'identique.
