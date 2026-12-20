# Sécurisation du frontend

## Mesures appliquées

### Content-Security-Policy (`vercel.json`)

```
default-src 'self';
script-src 'self' https://challenges.cloudflare.com;
style-src 'self' https://fonts.googleapis.com 'unsafe-inline';
font-src https://fonts.gstatic.com;
img-src 'self' data:;
connect-src 'self' https://challenges.cloudflare.com;
frame-src https://challenges.cloudflare.com;
form-action 'self'; base-uri 'self';
object-src 'none'; frame-ancestors 'none';
upgrade-insecure-requests
```

- `script-src 'self'` : **aucun script inline ni tiers** hormis Turnstile.
  Conséquence appliquée : `window.SITE_LANG='…'` inline supprimé des 5 pages
  (langue déduite de `<html lang>`) et le JS de `admin/` déplacé vers
  `admin/admin.js`.
- `style-src 'unsafe-inline'` : requis par les attributs `style=""` du
  markup et le `<style>` de l'admin — limité au CSS, sans impact script.
- `object-src 'none'` + `frame-ancestors 'none'` : pas d'applets, pas
  d'encadrement (clickjacking, doublon de `X-Frame-Options: DENY`).
- `connect-src 'self'` : le navigateur ne peut joindre que l'API same-origin
  (+ Cloudflare pour Turnstile). Aucun exfiltrateur possible par fetch/XHR.
- `upgrade-insecure-requests` : tout http:// est promu https://.

### Autres en-têtes

- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
  `Cross-Origin-Opener-Policy: same-origin` — déjà présents ou ajoutés.
- `Cache-Control: no-store` sur `/api` et `/admin` ; `noindex` idem.

## Audit XSS — résultat

- `assets/site.js` : aucun `innerHTML`/`outerHTML`/`document.write`/`eval` ;
  le seul point d'injection DOM est `textContent` (sûr) et `f.reset()`.
- `admin/admin.js` : `innerHTML` utilisé mais **toutes** les valeurs issues
  de l'API passent par `esc()` (`& < > "`) ; les `data-id` sont des UUID
  validés côté serveur ; `insertAdjacentHTML` ne reçoit que des constantes
  serveur (`STATUSES_FR`). Risque résiduel faible — CSP `script-src 'self'`
  rend toute exploitation impossible sans déjà posséder le token admin.
- Attributs `href` : `wa.me`, `mailto:`, liens internes — aucune URL
  construite depuis une saisie utilisateur.

## Bonnes pratiques respectées

- Pas de secret dans le HTML/JS public (`SITE.email`, `waNumber` sont publics
  par nature).
- `autocomplete` correct sur le formulaire, `novalidate` (validation serveur
  fait foi), honeypot `tabindex=-1` + `aria-hidden`.
- Accessibilité préservée : skip-link, labels, `aria-*` — la CSP n'altère
  ni le SEO (contenu statique, canonical/hreflang inchangés) ni les
  Core Web Vitals (aucune ressource ajoutée).
