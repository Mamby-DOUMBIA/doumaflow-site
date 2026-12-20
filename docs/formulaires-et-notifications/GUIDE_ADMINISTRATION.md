# Guide d'administration — Centre de contacts et demandes

URL : `https://<domaine>/admin` (local : `http://localhost:3000/admin` via `vercel dev`).

## Connexion

Saisir **email + mot de passe** du compte administrateur (table `admin_users`).

- Le **premier compte** est créé automatiquement à la première connexion réussie,
  depuis les variables `ADMIN_EMAIL` / `ADMIN_PASSWORD` (uniquement si la table
  `admin_users` est vide — ensuite ces variables ne servent plus).
- Après la première connexion, **changez le mot de passe** dans *Mon compte*,
  puis vous pouvez retirer `ADMIN_EMAIL`/`ADMIN_PASSWORD` des variables Vercel.
- La session est un jeton aléatoire de 24 h stocké en `sessionStorage` ;
  seul son **SHA-256** est conservé en base (`admin_sessions`).
- `ADMIN_TOKEN` reste accepté comme **jeton maître** pour les scripts/intégrations
  (`Authorization: Bearer …`), mais ne permet pas de changer de mot de passe.
- Protection anti force-brute : 8 échecs / 10 min par IP (+ 5 par IP+email),
  hachage des mots de passe en **scrypt**, comparaison en temps constant.

## Tableau de bord

Cartes : total, aujourd'hui, 7 derniers jours, nouvelles, en cours, échecs notifications récents.
Graphiques : répartition par statut et par type de formulaire. Demandes récentes cliquables.

## Liste et filtres

- Recherche plein texte : nom, entreprise, email, téléphone, référence.
- Filtres : statut, type de formulaire, plage de dates. Pagination « Charger plus ».
- Cliquer une ligne → panneau de détail.

## Détail d'une demande

- Toutes les informations + message + URL d'origine.
- **Traitement** : changer le statut, assigner un responsable, notes internes → **Enregistrer**.
- **Notifications** : statut par canal (envoyé/échoué/ignoré), historique de chaque tentative
  (date, canal, statut, détail erreur), boutons de renvoi manuel.
- **Commentaires** : fil interne horodaté.
- **Supprimer** : deux options —
  - *Anonymiser* : efface nom/email/téléphone/message/champs personnels mais conserve
    la ligne pour les statistiques (recommandé, conforme RGPD).
  - *Supprimer définitivement* : purge la demande + historique notifications +
    commentaires (cascade). **Irréversible.**

## Mon compte

- Affiche l'identité et le type de session.
- **Changer le mot de passe** : mot de passe actuel + nouveau (10 caractères min.).
  Toutes les **autres** sessions sont révoquées ; la session courante reste active.
- **Déconnexion** : ferme la session côté serveur et efface le stockage local.

## Statuts

`new` Nouvelle · `unread` Non lue · `in_progress` En cours · `waiting` En attente d'infos · `done` Traitée · `converted` Convertie en client · `rejected` Rejetée · `archived` Archivée.

## Export

**Exporter CSV** reprend les filtres actifs (référence, date, type, coordonnées, message, statuts de notification).

## Test des connexions

**Tester les connexions** envoie un e-mail et un WhatsApp de test vers les comptes configurés — sans créer de fausse demande.

## API back-office (pour intégrations)

Authentification : `Authorization: Bearer <session_token>` (login) **ou** `Bearer $ADMIN_TOKEN` (maître).

- `POST /api/admin/auth` `{action:"login",email,password}` → `{token,user}`
- `POST /api/admin/auth` `{action:"logout"|"me"|"change_password",...}`
- `GET /api/admin/leads?status=&form_type=&q=&from=&to=&limit=&offset=` → liste
- `GET /api/admin/leads?id=<uuid>` → détail + tentatives + commentaires
- `GET /api/admin/leads?format=csv` → export CSV
- `GET /api/admin/leads?stats=1` → compteurs
- `PATCH /api/admin/leads?id=<uuid>` → `{status?, assignee?, internal_notes?}`
- `POST /api/admin/leads` `{action:"comment",id,body,author}` / `{action:"resend",id,channel}` / `{action:"delete",id,mode:"anonymize"|"purge"}`
- `POST /api/admin/test` `{channel:"email"|"whatsapp"|"all"}`
