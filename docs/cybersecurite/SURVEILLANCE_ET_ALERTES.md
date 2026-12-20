# Surveillance, détection et alertes

## Ce qui existe déjà

| Source | Donnée | Où |
|---|---|---|
| Vercel Functions | logs `console.error` (erreurs API, échecs Resend/Meta/Supabase) | Vercel → Logs |
| Vercel Analytics/Speed Insights | trafic, performances (si activés) | Dashboard Vercel |
| `notification_attempts` | chaque envoi e-mail/WhatsApp : canal, statut, HTTP, détail tronqué | Table Supabase (visible dans `/admin`) |
| `leads.ip_hash` | corrélation anti-abus par IP (hashée) | Table Supabase |
| Vercel Cron | exécution quotidienne de `/api/cron/retry` | Vercel → Cron Jobs |

## Ce qu'il faut activer (manuel)

1. **Vercel → Project → Observability/Logs** : activer la rétention et
   les alertes sur les fonctions en erreur (erreurs 5xx).
2. **Vercel → Firewall (si plan Pro)** : règles de rate limiting
   supplémentaires sur `/api/leads` (ex. 100 req/min/IP) et
   `/api/admin/*` — défense en profondeur au-dessus du code.
   Sur plan Hobby : la protection DDoS edge de base est incluse.
3. **Alertes e-mail** : Vercel notifie déjà les échecs de déploiement ;
   ajouter une surveillance externe gratuite (UptimeRobot / Better Stack)
   sur `https://doumaflow.vercel.app/` et `POST /api/leads` (healthcheck
   applicatif léger : un GET sur `/` suffit pour la dispo).
4. **Supabase → Logs** : activer les logs Postgres + API pour tracer les
   accès `service_role` et détecter des lectures anormales de `leads`.
5. **Détection de pics de soumissions** : requête SQL hebdomadaire sur
   `leads` groupée par `ip_hash`/`form_type` — pic anormal = spam ou attaque.
   Exemple :
   ```sql
   select ip_hash, count(*) from leads
   where created_at > now() - interval '1 hour'
   group by ip_hash having count(*) > 10;
   ```

## Ce qu'il ne faut JAMAIS journaliser

- Mots de passe (aucun ici), `ADMIN_TOKEN`, `CRON_SECRET`, clés API —
  le code ne les loggue pas ; vérifier qu'aucun `console.log` ne les
  référence (`grep -rn "console.log" api/` → uniquement erreurs).
- IP en clair : seul `ip_hash` est persisté.
- Corps complets des requêtes : `readBody` n'est jamais loggué.

## Signaux d'alerte à traiter

- Série de 401 sur `/api/admin/*` → tentative de force brute (rate limit
  déjà actif ; si > 10/10 min, envisager rotation du `ADMIN_TOKEN`).
- Pic de `leads` depuis un même `ip_hash` → activer Turnstile.
- Erreurs 5xx en série sur `/api/leads` → Supabase/Resend en panne ;
  les demandes restent enregistrées même si les notifications échouent
  (le cron `retry` les reprend).
- Modification inattendue de `vercel.json` ou des env → rotation des secrets.
