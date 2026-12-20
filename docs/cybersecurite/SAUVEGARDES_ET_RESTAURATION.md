# Sauvegardes et restauration

## Inventaire des données à sauvegarder

| Donnée | Volume | Criticité | Mécanisme existant |
|---|---|---|---|
| Tables Supabase (`leads`, `notification_attempts`, `comments`) | Faible (centaines de lignes/mois) | **Haute** (PII + pipeline commercial) | Backups gérés Supabase (selon plan) |
| Code source | — | Haute | Git (GitHub) — complet |
| Configuration | `vercel.json`, `.env.example` | Haute | Git + doc secrets |
| Variables d'environnement Vercel | — | **Critique** | **Non versionnées** — documenter les noms, pas les valeurs |
| Assets (images webp) | ~5 Mo | Faible | Git |

## Stratégie recommandée

### Base Supabase
- **Plan gratuit** : pas de backups automatiques → **export SQL mensuel
  manuel** depuis le SQL Editor :
  ```sql
  -- Ou plus simple : Dashboard → Database → Backups/Export, ou
  -- pg_dump via la connection string (session pooler, port 6543).
  ```
  Déposer le dump dans un stockage privé (Drive chiffré, bucket privé).
- **Plan Pro** : backups quotidiens + PITR 7 jours déjà inclus —
  vérifier qu'ils sont activés.
- **RPO cible** : 24 h (les leads sont recréables partiellement via
  relance, mais la perte de PII est un incident RGPD à déclarer).
- **RTO cible** : 4 h (restauration SQL + vérification).

### Export de secours simple (à planifier mensuellement)
```bash
# Via psql (pooler session) — ne JAMAIS committer le fichier produit
pg_dump "postgresql://postgres.<ref>:<mdp>@aws-0-eu-west-3.pooler.supabase.com:6543/postgres" \
  -t leads -t notification_attempts -t comments -Fc -f leads-backup-$(date +%Y%m%d).dump
```

### Code et config
- Git = sauvegarde permanente ; vérifier que `git push` est bien la seule
  source de vérité (pas de modifs directes dans Vercel).
- **Tester la restauration au moins une fois** : restaurer le dump dans un
  projet Supabase de test et vérifier `select count(*) from leads`.
  Une sauvegarde non restaurée n'est pas une sauvegarde.

## Procédure de reprise (résumé)

1. **Détection** : données manquantes/corrompues ou indisponibilité.
2. **Qualification** : restaurer d'abord sur un environnement de test.
3. **Confinement** : révoquer les clés si compromission suspectée
   (rotation `service_role`, `ADMIN_TOKEN`).
4. **Restauration** : `pg_restore`/`psql` du dernier dump validé.
5. **Vérification** : comptes, intégrité (`select` + spot-check),
   relance d'un envoi test via `/api/admin/test`.
6. **Documentation** : noter la cause et la perte éventuelle de données.
