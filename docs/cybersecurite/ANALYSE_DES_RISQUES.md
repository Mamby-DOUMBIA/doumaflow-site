# Analyse des risques (OWASP)

## OWASP Top 10 — applicabilité

| Risque | Verdict | Détail |
|---|---|---|
| A01 Broken Access Control | **Corrigé** | Routes admin derrière Bearer + rate limit ; RLS sans policy publique ; UUID validés avant interpolation PostgREST. |
| A02 Cryptographic Failures | **Partiel** | TLS géré par Vercel (HSTS preload confirmé) ; `ip_hash` salé (repli sur la clé service) ; secrets jamais côté client. Reste : MFA absent sur l'admin. |
| A03 Injection | **Corrigé** | SQL : PostgREST paramétré + filtres blanchis ; CSV : anti-injection formules ; e-mail/WhatsApp : tout échappé ; pas d'`eval`/`new Function`. |
| A04 Insecure Design | **Correct** | Honeypot + délai + rate limit + Turnstile optionnel ; erreurs génériques côté public (`Erreur interne du serveur`). |
| A05 Security Misconfiguration | **Corrigé** | CSP + COOP ajoutés ; `no-store` sur `/api` et `/admin` ; `X-Robots-Tag` ; debug absent ; `.env` gitignoré. |
| A06 Vulnerable Components | **N/A favorable** | Zéro dépendance npm → pas de CVE applicative ; Node ≥18 imposé par Vercel. |
| A07 Auth Failures | **Partiel** | Jeton admin long + timing-safe + anti-brute-force ; pas de MFA ni expiration (mono-opérateur — risque accepté, documenté). |
| A08 Data Integrity | **Correct** | Pas de CDN tiers non vérifié ; Turnstile/Resend/Meta en HTTPS ; sous-ressources : Google Fonts uniquement. |
| A09 Logging Failures | **Partiel** | `console.error` Vercel + `notification_attempts` journalisés ; pas d'alerte proactive ni de SIEM (recommandé : alertes Vercel). |
| A10 SSRF | **N/A** | Aucune URL fournie par l'utilisateur n'est fetchée côté serveur (seuls endpoints fixes Resend/Meta/Turnstile). |

## OWASP API Security Top 10

- API1 BOLA : les `id` sont des UUID validés et l'endpoint est admin-only → **corrigé**.
- API2 Auth cassée : token Bearer + rate limit → **correct** (MFA recommandé).
- API3 Property-level : `patchLead` n'accepte que `status/assignee/internal_notes` → **correct**.
- API4 Resource consumption : body ≤1 Mo, rate limits, `limit` borné → **correct**.
- API5 Function-level : `/api/leads` publique par design, admin isolé → **correct**.
- API6 Sensitive business flows : renvoi de notifications borné aux canaux whitelistés → **correct**.
- API7 SSRF / API8 Misconfig / API9 Inventory : inventaire exhaustif dans `CARTOGRAPHIE_*` → **correct**.
- API10 Unsafe consumption : réponses Resend/Meta stockées tronquées (500 car.) → **correct**.

## Risques résiduels assumés

- Rate limiter en mémoire : contournable si trafic réparti sur N instances
  (~N× la limite) — compensé par Turnstile à activer.
- Jeton admin unique sans rotation planifiée — procédure de rotation documentée.
- Données PII visiteurs : pas de politique de rétention/purge automatique —
  à définir (recommandation RGPD : purge > 24 mois).
