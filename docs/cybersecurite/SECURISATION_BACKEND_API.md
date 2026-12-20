# Sécurisation backend & API

## Mesures appliquées

### `api/_lib/http.js`
- `clientIp()` : `x-vercel-forwarded-for` (posé par la plateforme, non
  falsifiable) → sinon **dernière** entrée `x-forwarded-for` (ajoutée par
  l'edge ; la première était contrôlée par le client → usurpation possible).
- `tokenEqual()` : `crypto.timingSafeEqual` après contrôle de longueur —
  remplace `!==` sur les secrets.
- `readBody()` : plafond 1 Mo, JSON strict.

### `api/_lib/db.js`
- `UUID_RE` sur tous les IDs avant interpolation PostgREST
  (`getLead`, `patchLead`, `listAttempts`, `listComments`) → fin de la
  surface d'injection de filtres.
- `limit` borné 1–500, `offset` 0–100 000 (plus de `NaN`).
- Filtres `status`/`form_type` blanchis (`[^a-z_]`), `from`/`to` tronqués.

### `api/admin/leads.js`
- Auth : Bearer + `tokenEqual` + rate limit `adminreq` 120/10 min et
  `adminauth` 10 échecs/10 min par IP.
- `GET/PATCH ?id=` : UUID obligatoire → 400 sinon.
- Export CSV : neutralisation des formules (`= + - @ TAB CR` → préfixe `'`).
- `patchLead` n'accepte que `status` (whitelist), `assignee`, `internal_notes`
  — pas de mass assignment.

### `api/admin/test.js` / `api/cron/retry.js`
- `tokenEqual` + rate limit sur échecs (`admintestfail`, `cronfail`).

### `api/leads.js`
- `ip_hash` : sel `IP_SALT` ou repli dérivé de la clé service (jamais
  exposée) — plus de sha256 IPv4 non salé.

## Points vérifiés sans changement

- **SQL/NoSQL injection** : PostgREST paramétré ; aucune concaténation de
  valeurs libres dans les chemins (`id` UUID, autres champs en body JSON).
- **SSRF** : aucune URL utilisateur n'est fetchée (endpoints fixes uniquement).
- **Gestion des erreurs** : `serverError` renvoie un message générique ;
  le détail ne part que dans les logs Vercel.
- **CORS** : pas de `Access-Control-Allow-Origin` émis par le code ; la
  valeur `*` observée vient de la plateforme Vercel et est sans impact
  (API sans cookies/credentials).
- **Secrets** : lus uniquement depuis `process.env` ; jamais renvoyés dans
  les réponses ; la `service_role` ne quitte pas le serveur.
