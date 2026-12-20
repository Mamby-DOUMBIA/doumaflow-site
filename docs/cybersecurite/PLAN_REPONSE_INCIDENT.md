# Plan de réponse aux incidents

## Déclencheurs

- Pic anormal de soumissions, 401 répétés sur `/api/admin/*`, 5xx en série,
  alerte externe (monitoring), signalement tiers, comportement suspect
  dans `/admin`, secret potentiellement exposé (commit, capture, message).

## Procédure (8 étapes)

### 1. Détection & qualification
- Identifier : endpoint, IP (`ip_hash`), horodatage, payload observé.
- Sévérité : **critique** (secret exposé, données modifiées/supprimées,
  accès admin non autorisé) → passer directement à 3 ; sinon qualifier
  l'impact réel avant de réagir (éviter la sur-réaction).

### 2. Confinement (si critique)
- **Secret exposé** → rotation immédiate : `ADMIN_TOKEN`,
  `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `WHATSAPP_TOKEN`,
  `CRON_SECRET` (procédures dans `GESTION_SECRETS.md`) + redéploiement.
- **Spam/abus formulaire** → activer Turnstile (`TURNSTILE_SECRET` +
  site key), baisser temporairement le rate limit dans `api/leads.js`,
  purge des leads frauduleux via `/admin` ou SQL.
- **Site compromis (défaçage)** → Vercel → Deployments → **Instant Rollback**
  sur le dernier déploiement sain ; le code étant statique + fonctions
  isolées, la surface de persistance est nulle (pas de filesystem ni
  d'état serveur hors Supabase).

### 3. Éradication
- Corriger la cause racine dans le code (jamais « masquer » en changeant
  les logs ou en désactivant la fonctionnalité).
- Vérifier qu'aucun backdoor n'a été inséré (revue du diff du déploiement).

### 4. Restauration
- Restaurer les données si altérées (voir `SAUVEGARDES_ET_RESTAURATION.md`).
- Redéployer le correctif ; rejouer les tests de non-régression.

### 5. Vérification
- `curl -sI` : en-têtes de sécurité présents.
- `POST /api/leads` test → 200 + notification reçue.
- `/api/admin/leads` sans token → 401 ; avec mauvais token ×11 → 429.
- Requêtes SQL de contrôle : leads créés pendant l'incident,
  `notification_attempts` suspects.

### 6. Documentation
- Fichier `docs/cybersecurite/INCIDENT-YYYY-MM-DD.md` : chronologie,
  données touchées, actions, pertes éventuelles (obligation RGPD si PII).

### 7. Retour d'expérience
- Mettre à jour cet audit si une nouvelle classe de faille apparaît.
- Revue trimestrielle de la cartographie (nouveaux endpoints = nouvelle
  surface).

## Contacts / accès d'urgence

- Vercel : compte propriétaire (2FA) — rollback + env vars.
- Supabase : compte org — rotation `service_role`, restauration.
- Resend / Meta : dashboards respectifs — révocation de clés.
- Registrar du domaine : quand `doumaflow.com` sera branché.
