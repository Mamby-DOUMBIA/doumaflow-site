# Tests fonctionnels — Intégration WhatsApp

## Tests automatisés / statiques effectués

| # | Test | Résultat |
|---|---|---|
| 1 | `node --check assets/site.js` | ✅ Syntaxe valide |
| 2 | `waNumber` = `22383424547` → regex `^\d{8,15}$` | ✅ valide |
| 3 | Comptage `data-wa` / `#wa-form` / `.wa-btn` sur les 5 pages | ✅ 8 / 1 / 2 partout |
| 4 | `#wa` converti `<a>` → `<button>` + `</button>` fermé | ✅ 5/5 |
| 5 | CSP `script-src 'self'` : aucune injection inline | ✅ panneau via DOM API dans site.js |
| 6 | `[hidden]` sur `.wa` / `.wa-panel` avec `display:flex` | ✅ `.wa[hidden]{display:none}` ajouté |

## Tests manuels à effectuer (appareil réel)

### Bouton flottant
- [ ] Visible en bas à droite sur `/`, `/en/`, `/bm/`, `/zh/`, `/ar/` (desktop + mobile).
- [ ] N'empiète pas sur : menu mobile, formulaire, pied de page, FAQ.
- [ ] Survol → infobulle ; focus clavier → infobulle ; `Entrée` → panneau.
- [ ] Panneau : 8 motifs affichés dans la langue de la page.
- [ ] `Échap` / × / clic extérieur → fermeture ; focus rendu au bouton.

### Liens contextuels
- [ ] Hero → `wa.me/22383424547?text=…démo…` (accents conservés : `démonstration`, `d'une`).
- [ ] Tarifs → message « offres, forfaits et tarifs ».
- [ ] Cartes Enterprise/Sur mesure → message devis contenant « Forfait Enterprise » / « Offre sur mesure ».
- [ ] FAQ assistance → message « assistance ».
- [ ] Nav + footer → message « informations sur vos services ».
- [ ] Chaque message se termine par `Page : <url>`.

### Formulaire
- [ ] Remplir nom/entreprise/taille/besoin → « Continuer sur WhatsApp » reprend les champs.
- [ ] Envoyer le formulaire → `/api/leads` fonctionne comme avant (non régression).
- [ ] Le lien WhatsApp ne soumet pas le formulaire.

### Ouverture WhatsApp
- [ ] Android : app WhatsApp s'ouvre sur le bon numéro.
- [ ] iPhone : idem.
- [ ] Desktop sans app : WhatsApp Web.
- [ ] Desktop avec WhatsApp Desktop : app de bureau.
- [ ] **Vérifier la réception effective** d'un message test sur le +223 83 42 45 47.

### Responsive / accessibilité
- [ ] ≤860 px : panneau quasi pleine largeur, bouton 50 px.
- [ ] `prefers-reduced-motion` : pas d'animation.
- [ ] Page arabe (RTL) : panneau et infobulle du bon côté.
- [ ] Dark mode : panneau lisible.

## Limites connues

- Le panneau est **un préparateur de message**, pas une messagerie intégrée :
  aucune conversation n'apparaît dans le site (pas d'API Business).
- Statut « En ligne » non affiché volontairement : pas de présence temps réel.
  Seuls les horaires d'ouverture (lun–ven 8h–18h GMT) sont affichés.
- Les traductions bm/zh/ar des messages ont été relues par un humain
  (à faire vérifier par un locuteur natif si possible).
