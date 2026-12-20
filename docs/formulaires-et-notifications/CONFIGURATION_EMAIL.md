# Configuration e-mail (Resend)

## 1. Créer le compte et la clé

1. https://resend.com → créer un compte (gratuit : 100 e-mails/jour, 3 000/mois).
2. **API Keys → Create API Key** → récupérer `re_…`.
3. **Domains → Add Domain** → ajouter `doumaflow.com` et publier les enregistrements DNS indiqués (SPF `send`, DKIM `resend._domainkey`, MX pour les retours). L'expéditeur n'est pas vérifié tant que le domaine n'est pas validé — utiliser alors `onboarding@resend.dev` en test.

## 2. Variables d'environnement Vercel

**Configuration intermédiaire actuelle** (aucun domaine vérifié pour l'instant) :

```
RESEND_API_KEY=re_xxx
EMAIL_FROM=DoumaFlow <onboarding@resend.dev>
EMAIL_TO=foussenytraoreprof@gmail.com   # unique destinataire autorisé par Resend en mode test
ACK_EMAIL_ENABLED=false                  # les accusés aux visiteurs échoueraient (destinataires arbitraires)
```

> ⚠️ `onboarding@resend.dev` ne peut écrire QU'à l'adresse du propriétaire du compte Resend. Dès qu'un domaine est vérifié, remettre `EMAIL_FROM=DoumaFlow <contact@doumaflow.com>`, `EMAIL_TO=globaldouma@gmail.com` et `ACK_EMAIL_ENABLED=true`.

Configuration cible :

```
RESEND_API_KEY=re_xxx
EMAIL_FROM=DoumaFlow <contact@doumaflow.com>
EMAIL_TO=globaldouma@gmail.com
EMAIL_TO_BY_FORM={"demo_request":["contact@doumaflow.com"]}   # optionnel
ACK_EMAIL_ENABLED=true
```

- `EMAIL_TO` : liste séparée par des virgules — tous les admins notifiés.
- `EMAIL_TO_BY_FORM` : remplace `EMAIL_TO` pour un `form_type` donné.
- `ACK_EMAIL_ENABLED=false` pour désactiver l'accusé de réception visiteur.

4. **En attendant la vérification DNS** : Resend autorise l'expéditeur `onboarding@resend.dev`, mais uniquement vers l'adresse e-mail du propriétaire du compte Resend. Mettre alors `EMAIL_FROM=DoumaFlow <onboarding@resend.dev>` et `EMAIL_TO=<email du compte Resend>` pour les tests.

## 3. Ce qui est envoyé

| Message | Destinataire | Objet |
|---|---|---|
| Notification admin | `EMAIL_TO` / `EMAIL_TO_BY_FORM` | `[Demande de démonstration] Nom — Entreprise (DF-…)` |
| Accusé de réception | e-mail du visiteur | `Nous avons bien reçu votre demande — DF-…` |

Contenu : tableau HTML responsive (référence, type, nom, entreprise, e-mail, téléphone, taille, objet, page, date, message, champs extra). `Reply-To` = adresse d'expédition pour faciliter la réponse au visiteur.

## 4. Vérification

Back-office `/admin` → bouton **Tester les connexions** envoie un e-mail de test à `EMAIL_TO[0]` sans créer de demande. Vérifier la réception réelle en boîte mail (Resend dashboard → Logs pour le statut de livraison).

## Coût

Gratuit jusqu'à 3 000 e-mails/mois ; au-delà ~$20/mois (Pro).
