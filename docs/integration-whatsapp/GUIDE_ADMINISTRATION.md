# Guide d'administration — WhatsApp

## Modifier les textes sans toucher au code métier

Tous les libellés et messages sont dans `WA_I18N` (`assets/site.js`), par langue :

| Clé | Rôle |
|---|---|
| `fab` | Infobulle / aria-label du bouton flottant |
| `panelTitle`, `avail`, `greeting`, `help`, `note`, `close` | Textes du panneau |
| `pageLabel` | Préfixe de l'URL ajoutée aux messages (« Page : … ») |
| `formCta`, `formTpl`, `fName`…`fNeed` | Bouton « Continuer sur WhatsApp » et gabarit |
| `labels` | Libellé des 8 motifs du panneau |
| `msgs` | Message prérempli par motif (`{ctx}` = contexte optionnel) |

### Ajouter un motif

1. Ajouter la clé dans `labels` et `msgs` pour **les 5 langues**
   (fr, en, bm, zh, ar) — le panneau itère sur `Object.keys(W.labels)`.
2. Le motif devient automatiquement disponible dans le panneau.

### Ajouter un point d'entrée contextuel

Dans n'importe quelle page HTML :

```html
<a href="https://wa.me/22383424547"
   data-wa="demo"               <!-- motif : general|product|pricing|demo|quote|partnership|support|other -->
   data-wa-ctx="Forfait Pro"    <!-- optionnel : produit/offre/page d'origine -->
   target="_blank" rel="noopener">Discuter sur WhatsApp</a>
```

`site.js` réécrit le `href` au chargement avec le message traduit + le contexte
+ l'URL de la page. Le `href` statique reste le fallback sans JS.

### Couleurs / apparence

- Bouton flottant : `#25d366` (vert WhatsApp officiel) — `.wa` dans `site.css`.
- Boutons contenu : `.b.wa-btn` (vert plein) et `.b.wa-btn.o` (contour).
- Panneau : suit les variables CSS du site (`--card`, `--ink`, `--line`),
  donc dark mode et RTL déjà gérés.

### Activation / désactivation

`SITE.whatsapp.enabled = false` masque le FAB et désactive l'enrichissement
des liens. Pour masquer aussi les boutons de contenu, supprimer les ancres
`data-wa` / `.wa-btn` des pages (ou ajouter une classe `wa-off` sur `<body>`
et une règle CSS — non implémenté volontairement pour rester simple).

## Formulaire : « Continuer sur WhatsApp »

- `#wa-form` vit sous le bouton d'envoi ; son `href` est recalculé à chaque
  saisie (`input` sur `#f`).
- Le formulaire continue d'envoyer vers `/api/leads` normalement : le lien
  WhatsApp est **un canal alternatif**, pas une soumission.
- Données incluses : nom, entreprise, taille, besoin (300 car. max), page.
  Email/téléphone exclus par défaut (données personnelles — l'utilisateur peut
  les ajouter dans WhatsApp). Voir `SECURITE` dans `ARCHITECTURE_WHATSAPP.md`.

## Analytics

Les liens portent `data-ev="wa_hero"`, `wa_contact`, `wa_form` → événements
Plausible `wa_hero`, `wa_contact`, `wa_form` si Plausible est chargé.

## Dépendances externes

Aucune. Pas de SDK WhatsApp, pas de script tiers → compatible avec la CSP
`script-src 'self'` de `vercel.json`.
