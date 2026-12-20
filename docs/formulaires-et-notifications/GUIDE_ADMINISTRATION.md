# Guide d'administration — Centre de contacts et demandes

URL : `https://<domaine>/admin` (local : `http://localhost:3000/admin` via `vercel dev`).

## Connexion

Saisir `ADMIN_TOKEN` (variable d'environnement Vercel). Le jeton est conservé en `sessionStorage` — il disparaît à la fermeture de l'onglet.

## Tableau de bord

Cartes : total, aujourd'hui, 7 derniers jours, nouvelles, en cours, en attente, traitées, rejetées/archivées.

## Liste et filtres

- Recherche plein texte : nom, entreprise, email, téléphone, référence.
- Filtres : statut, type de formulaire, plage de dates.
- Cliquer une ligne → panneau de détail.

## Détail d'une demande

- Toutes les informations + message + URL d'origine.
- **Traitement** : changer le statut, assigner un responsable, notes internes → **Enregistrer**.
- **Notifications** : statut par canal (envoyé/échoué/ignoré), historique de chaque tentative (date, canal, statut, détail erreur), boutons de renvoi manuel.
- **Commentaires** : fil interne horodaté.

## Statuts

`new` Nouvelle · `unread` Non lue · `in_progress` En cours · `waiting` En attente d'infos · `done` Traitée · `converted` Convertie en client · `rejected` Rejetée · `archived` Archivée.

## Export

**Exporter CSV** reprend les filtres actifs (référence, date, type, coordonnées, message, statuts de notification).

## Test des connexions

**Tester les connexions** envoie un e-mail et un WhatsApp de test vers les comptes configurés — sans créer de fausse demande.

## API back-office (pour intégrations)

Tous les endpoints exigent `Authorization: Bearer $ADMIN_TOKEN` :

- `GET /api/admin/leads?status=&form_type=&q=&from=&to=&limit=&offset=` → liste
- `GET /api/admin/leads?id=<uuid>` → détail + tentatives + commentaires
- `GET /api/admin/leads?format=csv` → export CSV
- `GET /api/admin/leads?stats=1` → compteurs
- `PATCH /api/admin/leads?id=<uuid>` → `{status?, assignee?, internal_notes?}`
- `POST /api/admin/leads` `{action:"comment",id,body,author}` / `{action:"resend",id,channel}`
- `POST /api/admin/test` `{channel:"email"|"whatsapp"|"all"}`
