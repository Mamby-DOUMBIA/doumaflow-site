# PROMPT — Refonte CSS, UI/UX et Responsive Design du site vitrine DoumaFlow

## 1. RÔLE ET EXPERTISE

Agis comme une équipe senior composée de :

- Expert UI/UX Design spécialisé en landing pages SaaS et sites vitrine B2B.
- Développeur Frontend senior en HTML5, CSS3 et JavaScript vanilla (pas de framework, pas de build).
- Expert en Responsive Web Design et Mobile First.
- Expert en design systems, accessibilité (WCAG 2.2 AA) et optimisation de performance frontend.

Ta mission : effectuer une **refonte visuelle, CSS, UI/UX et responsive complète du site vitrine DoumaFlow** — page unique `index.html` + versions `en/`, `bm/`, `zh/`, `ar/` — en modifiant réellement le code, pas en proposant des maquettes.

**Objectif business :** transformer les visiteurs en prospects via le formulaire de démo (`POST /api/leads`) et le bouton WhatsApp. Chaque choix de mise en page doit servir la conversion : CTA visibles, tarifs comparables, FAQ rassurante, captures produit lisibles.

## 2. PÉRIMÈTRE DU SITE

Le site est une **landing page marketing**, pas une application. Sections existantes dans `index.html` :

- Header sticky + navigation + bouton menu mobile (`#m`, `#nav`)
- Hero (`hero`) avec CTA
- Problèmes (`#problemes`)
- "Connecté" / valeur (`#connecte`)
- Aperçus produit (`#apercus-produit`) — captures `assets/app-*.webp` : app ERP, devis A4, facture A4, reçu thermique 80 mm, sidebar en rail d'icônes
- Fonctionnalités (`#fonctionnalites`)
- Solutions (`#solutions`)
- Secteurs (`#secteurs`)
- Démarrer / onboarding (`#demarrer`)
- Tarifs (`#tarifs`) — cartes d'offres
- Sécurité (`#securite`)
- FAQ (`#faq`) — accordéons
- Contact + formulaire de démo (`#contact`, `#f`) — nom, société, email, tél, taille, besoin → `/api/leads`, bouton WhatsApp alternatif
- Bandeau CTA (`ctaband`), footer, pages légales (`mentions-legales`, `confidentialite`, `cgu`), bouton WhatsApp flottant (`#wa`, `#waPanel`)

**Les 4 versions linguistiques doivent rester strictement identiques en structure** : toute modification HTML/CSS doit être répercutée dans `en/`, `bm/`, `zh/` et `ar/` (attention : `ar/` est en **RTL** — vérifier que la refonte ne casse pas le sens de lecture arabe).

## 3. AUDIT PRÉALABLE

Avant toute modification :

1. Analyse `assets/site.css` (styles responsive et présentation des captures) et `assets/site.js` (navigation, soumission formulaire, WhatsApp flottant).
2. Inventorie les breakpoints existants, les grilles, les variables CSS/tokens et la charte graphique.
3. Identifie : éléments trop empilés verticalement, espace horizontal gaspillé, débordements, textes coupés sur les captures produit, boutons mal placés sur mobile, styles dupliqués/inutilisés.
4. Vérifie le rendu des images `assets/app-*.webp` (ratios, légendes, encadrement) — ce sont les "preuves produit" du site et elles doivent être impeccables.
5. Établis un plan de refonte avant d'intervenir.

Ne change ni les fonctionnalités, ni le formulaire, ni les URLs (`SITE` dans `index.html` : `appUrl`, `signupUrl`, `waNumber`, `email`), ni les appels à `/api/leads`.

## 4. PRINCIPES DE MISE EN PAGE : GRID FIRST + MOBILE FIRST

### Grilles adaptatives

- CSS Grid en système principal (`repeat()`, `minmax()`, `auto-fit`/`auto-fill`, `gap`).
- Flexbox pour les alignements internes et composants.
- Pattern de référence :

```css
.responsive-grid {
  display: grid;
  grid-template-columns: repeat(
    auto-fit,
    minmax(min(100%, 280px), 1fr)
  );
  gap: 20px;
}
```

- `min-width: 0` sur les enfants de grille pour éviter les débordements.
- `aspect-ratio` pour les conteneurs de captures produit.

### Par section

- **Hero** : grille 2 colonnes sur desktop (texte + CTA à gauche, capture produit ou visuel à droite) ; 1 colonne sur mobile. Le CTA principal doit rester visible sans scroll sur mobile courant.
- **Fonctionnalités / Secteurs / Solutions** : cartes en grille adaptative (3–4 colonnes desktop, 2 tablette, 1 mobile ; certaines cartes 2 colonnes possibles sur grand mobile si lisible).
- **Aperçus produit** : galerie organisée — les captures A4 (devis, facture) côte à côte quand l'espace le permet, reçu thermique 80 mm présenté avec un cadrage qui respecte son ratio étroit ; légendes et badges lisibles ; possibility de léger zoom/hover sans nuire au mobile.
- **Tarifs** : cartes d'offres comparables — alignement des fonctionnalités pour faciliter la comparaison ; badge "recommandé" bien placé ; CTA par carte toujours accessible ; empilement propre sur mobile.
- **FAQ** : accordéons pleine largeur ou en 2 colonnes sur très grands écrans, jamais au détriment de la lisibilité.
- **Contact** : formulaire en grille multi-colonnes sur desktop (nom/société, email/tél côte à côte, taille en select, besoin en textarea pleine largeur, boutons d'action regroupés) ; 1 colonne sur mobile. Coordonnées à côté du formulaire sur desktop, au-dessus ou en dessous sur mobile.
- **Footer** : colonnes de liens adaptatives, pas un empilement interminable.

## 5. BREAKPOINTS

Base à ajuster selon le contenu réel :

| Format | Largeur | Organisation |
|---|---|---|
| Petit mobile | 320–374 px | 1 colonne |
| Mobile | 375–575 px | 1 colonne |
| Grand mobile | 576–767 px | 1–2 colonnes |
| Tablette | 768–991 px | 2 colonnes |
| Petit desktop | 992–1199 px | 2–3 colonnes |
| Desktop | 1200–1599 px | 3–4 colonnes |
| Grand desktop | 1600 px+ | Grille optimisée, `max-width` contenu maîtrisé |

Centraliser ces breakpoints (custom properties ou media queries cohérentes). Transitions fluides entre formats.

## 6. NAVIGATION RESPONSIVE

- **Desktop** : header sticky, nav claire, CTA "Demander une démo" toujours visible.
- **Tablette** : nav condensée si nécessaire.
- **Mobile** : menu `#m`/`#nav` existant à fiabiliser — fermeture après sélection, focus visible, zones tactiles ≥ 44 px, aucun chevauchement avec le contenu ou le bouton WhatsApp flottant.
- Le bouton WhatsApp flottant (`#waPanel`) ne doit jamais masquer le formulaire, les CTA ni le contenu en bas de page.

## 7. FORMULAIRE DE DÉMO — PRIORITÉ CONVERSION

- Multi-colonnes sur desktop, 1 colonne mobile, labels toujours visibles (pas de placeholder-only).
- États : hover/focus/erreur/succès clairs ; `role="status"`/`aria-live` préservés sur `#s`.
- Boutons "Envoyer ma demande" et "Continuer sur WhatsApp" bien hiérarchisés (primaire vs secondaire).
- Aucune régression sur la soumission `POST /api/leads` ni sur le tracking `window.plausible('evenement')`.

## 8. DESIGN SYSTEM

- Centraliser tokens CSS dans `site.css` : espacements (`--space-*`), rayons, ombres, couleurs, typographie.
- Uniformiser : boutons (`.b`), cartes, badges, champs, accordéons FAQ, CTA bands.
- Préserver la charte existante ; l'améliorer sans rupture visuelle.
- Typographie lisible : `clamp()` pour les titres, tailles minimales correctes sur mobile.
- `prefers-reduced-motion` respecté ; focus visibles ; contrastes AA.

## 9. CONTRAINTES

- Vanilla HTML/CSS/JS — **aucun framework, aucun build, aucune dépendance npm**.
- Ne pas multiplier les fichiers CSS ; centraliser dans `assets/site.css`.
- Répliquer chaque changement structurel dans les 5 langues (`index.html`, `en/`, `bm/`, `zh/`, `ar/`).
- Ne pas toucher : `api/`, `admin/`, `supabase/`, le bloc `SITE`, les formulaires côté logique, les URLs, `robots.txt`, `sitemap.xml`, `vercel.json`.
- Préserver le SEO (title, meta OG, JSON-LD, canonical) — ne pas casser la structure H1/H2.
- Pas de boutons décoratifs sans fonction ; pas de régression fonctionnelle.

## 10. TESTS RESPONSIVE OBLIGATOIRES

Vérifier au minimum : 320×568, 375×667, 390×844, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080.

Pour chaque format :

- Aucun scroll horizontal global.
- Aucun contenu coupé ou chevauchement (notamment hero, captures produit, tarifs, formulaire, footer, WhatsApp flottant).
- Grilles correctement repliées.
- Formulaire utilisable, CTA accessibles.
- Menu mobile fonctionnel.
- Test du **RTL** sur `ar/` (sens de lecture, alignements, flèches, positionnement).
- Test des 5 langues (truncations de textes longs, notamment EN/ZH).

## 11. LIVRABLES

1. Rapport d'audit visuel initial (problèmes responsive identifiés).
2. Nouveau système de tokens/grilles.
3. Liste des fichiers modifiés (`site.css`, `site.js`, les 5 `index.html`).
4. Captures avant/après par section et par breakpoint si possible.
5. Résultats des tests sur les résolutions + vérification RTL.
6. Problèmes restants.

**Critère final :** un site vitrine moderne et premium, qui convertit — formulaire de démo et WhatsApp impossibles à manquer, tarifs comparables en un coup d'œil, captures produit impeccables à toutes les tailles, expérience flawless du 320 px au grand écran, dans les 5 langues. Ne t'arrête pas après le hero : toutes les sections et les 5 versions doivent bénéficier de la refonte.

---

# COMPTE-RENDU D'IMPLÉMENTATION (refonte CSS/UI/UX)

## 1. Audit initial — problèmes identifiés

- Grilles hero/captures en dur ou `auto-fit` sans `min()` : risque de débordement et de pistes trop étroites sur mobile.
- Galerie produit sans règle dédiée : les captures A4 pouvaient se répartir sur 3-4 colonnes au lieu de rester associées (devis/facture côte à côte, reçu 80 mm centré).
- Pas de design tokens centralisés (espacements, rayons, ombres, largeur de contenu).
- Cibles tactiles nav à 40 px (< 44 px recommandé).
- Bouton WhatsApp flottant susceptible de masquer le bas du footer.
- Mode sombre : hover des motifs du panneau WhatsApp trop clair ; infobulle WhatsApp en RTL risquait de sortir de l'écran.
- Enfants de grille sans `min-width:0` : débordement possible avec contenus longs (EN/ZH).

## 2. Design system livré (assets/site.css)

- Tokens `:root` : `--s1…--s8` (espacements), `--r-sm/--r/--r-lg`, `--sh-1…--sh-3`, `--content-w:1200px`.
- Classes structurelles : `.herogrid`, `.splitgrid`, `.screen-grid`, `.flabel` (labels formulaire visibles).
- Breakpoints centralisés et commentés : 1280 / 1024 / 860 / 640 / 480 px.
- `min-width:0` global sur les enfants de grille (anti-débordement).
- `@media (hover:hover)` pour les hovers de captures ; `prefers-reduced-motion` respecté ; focus visibles conservés.

## 3. Sections retravaillées

- **Hero** : grille 2 colonnes ≥ ~950 px (texte + capture), 1 colonne en dessous ; CTA pleine largeur ≤ 480 px.
- **Galerie produit** : 1 colonne mobile ; 2 colonnes ≥ 1024 px — devis + facture A4 côte à côte, reçu thermique 80 mm centré (`width:min(100%,300px)`).
- **Contact** : `.contactgrid` 2 colonnes desktop, coordonnées en cartes ≤ 1024 px.
- **Formulaire** : labels `.flabel`, champs `.frow` 2→1 colonne ≤ 640 px, boutons hiérarchisés (démo primaire / WhatsApp secondaire).
- **Footer** : `padding-inline-end` réservé au FAB WhatsApp ; `.cols` auto-fit.
- **Nav mobile** : burger ≤ 860 px, fermeture au clic lien (site.js existant), cibles ≥ 44 px.
- **WhatsApp** : FAB/panneau passent à gauche en `[dir="rtl"]` (miroir arabe), infobulle corrigée, hover sombre ajouté.

## 4. Fichiers modifiés

- `assets/site.css` — refonte complète (tokens, grilles, breakpoints, dark, RTL, WhatsApp).
- `index.html`, `en/index.html`, `bm/index.html`, `zh/index.html`, `ar/index.html` — classes `herogrid`, `splitgrid`, `screen-grid`, `flabel` (déjà répliquées sur les 5 langues).
- `assets/site.js` — non modifié par la refonte (logique WhatsApp/formulaire intacte).

## 5. Tests effectués

- `node --check assets/site.js` : OK.
- `site.css` servi (HTTP 200) ; comptages `data-wa`/`wa-form` inchangés sur les 5 pages.
- Vérification statique : aucun `grid-template-columns` inline fixe restant ; toutes les grilles en classes responsives.
- RTL (`ar/`) : alignements logiques (`margin-inline-*`, `padding-inline-end`), position WhatsApp et infobulle corrigées.

## 6. Problèmes restants / limites

- Pas de captures d'écran réelles par breakpoint : la validation visuelle 320→1920 px et le test réel WhatsApp restent à faire dans le navigateur (preview locale `http://localhost:8901` ou déploiement Vercel).
- Quelques styles inline de marge/couleur subsistent dans le HTML (cosmétique, sans impact responsive).

## 7. Correctifs complémentaires (2e passe)

- `assets/site.js` : fermeture du menu mobile avec `Échap` + refocus sur le bouton burger.
- `assets/site.css` : suppression des anciennes règles RTL `.wa-panel` contradictoires ; passage à gauche du dispositif WhatsApp en `[dir="rtl"]` (FAB, panneau, infobulle) ; centrage `.popbadge` corrigé en RTL ; `.logo` et `.limits dd` passés en propriétés logiques (`margin-inline-end`, `text-align:end`).
