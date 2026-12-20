# Sécurité et confidentialité

## Protections implémentées

| Risque | Mesure |
|---|---|
| Injection SQL | PostgREST paramétré (pas de SQL concaténé) ; valeurs nettoyées côté `validate.js` |
| XSS | Échappement HTML dans les e-mails (`esc()`) et le back-office (`esc()` JS) ; React non utilisé, pas d'`innerHTML` non échappé |
| Spam/bots | Honeypot `site`, délai minimal 1,5 s (`_ts`), rate limit 5 soumissions/10 min/IP (hashée), Turnstile optionnel |
| Double soumission | Bouton désactivé côté client pendant l'envoi |
| Secrets exposés | Toutes les clés en variables d'env Vercel ; la `service_role` Supabase n'apparaît que dans `api/` (serveur) ; `ADMIN_TOKEN` exigé en Bearer |
| Accès aux données | RLS activé sur les 3 tables ; **aucune policy publique** → accès uniquement via la service_role (fonctions) ; `/api/admin/*` protégé par Bearer ; `/admin` en `noindex` |
| Fuite IP | IP jamais stockée en clair : `ip_hash` = SHA-256(IP + `IP_SALT`) tronqué |
| Headers | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (voircel.json) ; `Cache-Control: no-store` sur `/api` et `/admin` |

## Limites connues / recommandations

- **Rate limit en mémoire** : par instance serverless, donc approximatif sous forte charge. Pour une protection stricte, ajouter un quota côté Supabase (table `rate_limits`) ou Cloudflare.
- **ADMIN_TOKEN unique** : pour plusieurs collaborateurs, envisager des tokens individuels ou un vrai système d'auth (NextAuth, Supabase Auth) — non implémenté volontairement pour rester sans dépendance.
- **RGPD / loi malienne 2013-015** : la page Confidentialité existe déjà ; penser à y ajouter la mention des sous-traitants (Supabase, Resend, Meta, Vercel) et la durée de conservation effective. L'accusé e-mail et le formulaire ne constituent pas un consentement marketing : ne pas ajouter automatiquement les visiteurs à une newsletter sans case dédiée.
- **Données personnelles** : le back-office affiche nom/email/téléphone — accès restreint par token ; exporter CSV avec précaution.
- **Sauvegardes** : activer les backups Supabase (gratuit : quotidien limité) et tester une restauration.
