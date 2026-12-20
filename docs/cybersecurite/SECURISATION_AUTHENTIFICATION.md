# Sécurisation de l'authentification et du back-office

## Modèle réel

- **Un seul compte** : l'opérateur, via `ADMIN_TOKEN` (jeton long aléatoire
  dans les variables d'environnement Vercel).
- Page `/admin` : HTML statique, jeton saisi → `sessionStorage` → en-tête
  `Authorization: Bearer` sur chaque appel `/api/admin/*`.
- Vérification serveur : `tokenEqual()` (temps constant) + rate limit
  (`adminreq` 120 req/10 min, `adminauth` 10 échecs/10 min par IP).
- Le jeton n'apparaît **jamais** dans le HTML, le JS public ou les bundles.

## État vs exigences

| Exigence | État |
|---|---|
| Authentification robuste | ✅ jeton ≥ 32 caractères aléatoires requis (à générer) |
| Hachage mots de passe | N/A — pas de mots de passe, jeton bearer |
| Anti force brute | ✅ rate limit par IP sur échecs (10/10 min) |
| Sessions | `sessionStorage` (par onglet, meurt à la fermeture) — pas de cookie → pas de CSRF possible sur l'API (Bearer non envoyé automatiquement) |
| Déconnexion | ✅ bouton → purge sessionStorage + reload |
| Expiration | ⚠️ le jeton vit tant qu'il n'est pas révoqué côté env — procédure de rotation documentée |
| MFA | ❌ absent — compensé par : jeton long + rate limit + page noindex + CSP. Pour un mono-opérateur, acceptable ; si l'équipe grandit → migrer vers Supabase Auth avec MFA (le projet ERP l'a déjà). |
| Journalisation | Tentatives tracées dans les logs Vercel (IP + status) ; pas de journal dédié — voir `SURVEILLANCE_ET_ALERTES.md` |
| Reset mot de passe | N/A jeton — rotation = régénérer `ADMIN_TOKEN` et redéployer |

## Points à durcir (procédure)

1. Générer `ADMIN_TOKEN` : `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
2. Rotation : changer la variable Vercel → redéploiement → l'ancien jeton
   devient immédiatement invalide (comparaison côté serveur).
3. Ne jamais partager le jeton par email/chat non chiffré ; usage ponctuel
   puis révocation si compromission suspectée.
4. Si plusieurs opérateurs : migrer vers Supabase Auth (email + MFA TOTP)
   — l'infrastructure existe déjà dans le projet ERP principal.
