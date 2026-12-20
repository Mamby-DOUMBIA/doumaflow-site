# Architecture WhatsApp

## Niveau implémenté : liens officiels `wa.me` (niveau 1)

Le dispositif repose **uniquement** sur le mécanisme officiel `https://wa.me/<numéro>?text=<message>` :

- WhatsApp (app Android/iOS/Desktop) ou WhatsApp Web s'ouvre selon l'environnement du visiteur.
- Le visiteur **relit et envoie lui-même** son message — rien n'est envoyé automatiquement.
- Aucun script tiers, aucune iframe, aucun widget non officiel.

Ce niveau est volontairement simple, gratuit et sans dépendance Meta.

## Composants

```
assets/site.js
├── SITE.whatsapp          → configuration (enabled, position)
├── SITE.waNumber           → numéro international sans « + »
├── WA_I18N[lang]           → textes du panneau + 8 motifs + gabarits de messages
├── waUrl(text)             → construit https://wa.me/…?text=encodeURIComponent(…)
├── waMessage(motif, ctx)   → message + contexte (data-wa-ctx) + URL de la page
├── [data-wa]               → liens contextuels (href réécrit au chargement)
├── #wa-form                → « Continuer sur WhatsApp » (pré-remplit depuis le formulaire)
└── #wa + #waPanel          → bouton flottant + panneau de contact injecté en DOM

assets/site.css             → .wa (FAB), .wa-panel, .wa-motif, .b.wa-btn, responsive/RTL/dark/reduced-motion
```

## Points d'entrée côté pages (5 locales)

| Emplacement | Attribut | Motif |
|---|---|---|
| Navigation (menu mobile + desktop) | `data-wa="general"` | Informations générales |
| Hero | `data-wa="demo"` | Demande de démonstration |
| Note sous les tarifs | `data-wa="pricing"` | Tarifs et abonnements |
| Cartes Enterprise / Sur mesure | `data-wa="quote"` + `data-wa-ctx="Forfait …"` | Devis contextualisé |
| FAQ « assistance » | `data-wa="support"` | Assistance technique |
| Section Contact (bloc infos) | `data-wa="demo"` | Démonstration |
| Formulaire | `#wa-form` (rempli dynamiquement) | Démo + champs du formulaire |
| Pied de page | `data-wa="general"` | Informations générales |
| Bouton flottant | panneau `#waPanel` | 8 motifs au choix |

## Construction des messages

`waMessage(motif, ctx)` :

1. Prend le gabarit traduit du motif (`W.msgs[motif]`).
2. Si `ctx` est fourni (`data-wa-ctx`) : substitution de `{ctx}` ou ajout en nouvelle ligne.
3. Ajoute toujours `Page : <url courante>` (aucune donnée personnelle dans l'URL).
4. `encodeURIComponent` préserve accents, apostrophes, espaces et caractères spéciaux.

Le message « Continuer sur WhatsApp » reprend les champs **non sensibles** du formulaire
(nom, entreprise, taille, besoin ≤ 300 car., page). Email et téléphone ne sont **pas**
inclus automatiquement : l'utilisateur peut les ajouter dans WhatsApp s'il le souhaite.

## Accessibilité

- FAB : `<button>` avec `aria-label`, `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`.
- Infobulle CSS `::after` via `data-tip` (visible au survol et au focus clavier).
- Panneau : `role="dialog"`, focus placé sur le premier motif à l'ouverture,
  retour focus sur le FAB à la fermeture, fermeture par `Échap` et clic extérieur.
- `prefers-reduced-motion` respecté (transitions désactivées).
- Contraste : bouton vert `#25d366` / texte `#0b3d26`.

## Comportement sans JavaScript

- Le FAB reste `hidden` (comportement inchangé : il était déjà injecté par JS).
- Les liens `data-wa` conservent leur `href="https://wa.me/22383424547"` de fallback
  (fonctionnels, sans message prérempli).
