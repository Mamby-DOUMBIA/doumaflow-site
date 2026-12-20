# Sécurisation de la base de données (Supabase)

## Schéma (`supabase/schema.sql`)

Tables : `leads`, `notification_attempts`, `comments` — toutes en
`uuid`/`bigserial`, FK `on delete cascade`, index sur `created_at`,
`status`, `email`, `lead_id`.

## Row Level Security — vérifié

```sql
alter table leads enable row level security;
alter table notification_attempts enable row level security;
alter table comments enable row level security;
-- AUCUNE policy créée
```

→ **Aucune lecture/écriture possible via la clé anon ou un JWT utilisateur.**
Seule la `service_role` (bypass RLS) utilisée par les fonctions Vercel
accède aux données. C'est le modèle le plus restrictif possible —
aucune donnée privée n'est atteignable « en modifiant un ID dans l'URL »
puisque le public n'a littéralement aucun droit.

## Points durs appliqués côté API

- IDs UUID validés avant toute interpolation PostgREST (fin de la surface
  d'injection de filtres sur `?id=`).
- `limit`/`offset` bornés ; `status`/`form_type` blanchis.
- Recherche `q` : wildcards PostgREST neutralisés (`(),.*` retirés).

## Cycle de vie des données

- `ip_hash` : SHA-256 tronqué 16 hex + sel — pas d'IP en clair.
- `user_agent`, `page_url`, `referrer` : tronqués 300–500 car.
- `notification_attempts.detail` : tronqué 500 car. (pas de payloads
  complets de providers).

## Recommandations restantes (opérations Supabase)

1. **Sauvegardes** : activer les backups quotidiens (offerts sur les plans
   payants ; sinon export SQL mensuel manuel — voir `SAUVEGARDES_ET_RESTAURATION.md`).
2. **Rétention PII** : définir une purge (ex. leads > 24 mois) — cron SQL
   ou Edge Function planifiée.
3. **Droits** : dans Supabase → Database → Roles, vérifier que `anon` et
   `authenticated` n'ont pas de GRANT résiduel sur les tables
   (`REVOKE ALL ON leads, notification_attempts, comments FROM anon, authenticated;`
   — la RLS suffit, mais la défense en profondeur est gratuite).
4. **API keys** : ne jamais utiliser la `service_role` dans un frontend ;
   la `anon` key peut être exposée sans risque ici (RLS total).
5. **Logs** : activer les logs Postgres/Supabase pour détecter des accès
   anormaux à `leads`.
