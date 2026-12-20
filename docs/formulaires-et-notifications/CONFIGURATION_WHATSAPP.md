# Configuration WhatsApp (Meta WhatsApp Business Cloud API)

## État actuel

Le code est prêt (`api/_lib/notify.js` → `sendWhatsApp`) mais **désactivé par défaut** : il faut un compte Meta Business et un numéro WhatsApp Business.

## Étapes

1. https://business.facebook.com → créer/vérifier un compte Meta Business.
2. https://developers.facebook.com → **Créer une app** → ajouter le produit **WhatsApp**.
3. Dans l'API Setup : ajouter un numéro de téléphone (un numéro déjà sur WhatsApp Messenger classique devra migrer ou utiliser un second numéro).
4. Récupérer :
   - `WHATSAPP_TOKEN` : token d'accès permanent (System User token recommandé, sinon token temporaire 24 h).
   - `WHATSAPP_PHONE_ID` : "Phone number ID" affiché dans l'API Setup.
   - `WHATSAPP_TO` : numéro destinataire au format international sans `+` (ex. `22383424547`).
5. Variables Vercel :

```
WHATSAPP_ENABLED=true
WHATSAPP_TOKEN=EAAG...
WHATSAPP_PHONE_ID=1234...
WHATSAPP_TO=22383424547
```

## Templates approuvés (implémenté)

Si `WHATSAPP_TEMPLATE` est renseigné, l'envoi utilise `type: 'template'` au lieu de `type: 'text'` — fonctionnel **hors fenêtre 24 h**. Convention : le template doit avoir **7 variables de corps** `{{1}}`…`{{7}}` dans cet ordre :

1. Référence (`DF-…`) · 2. Nom · 3. Entreprise · 4. Email · 5. Téléphone · 6. Résumé du message (300 car. max) · 7. Page d'origine

Exemple de corps à soumettre dans WhatsApp Manager :
`Nouvelle demande {{1}} — {{2}} ({{3}}) — {{4}} — {{5}} — {{6}} — {{7}}`

Variables : `WHATSAPP_TEMPLATE=<nom_du_template>`, `WHATSAPP_TEMPLATE_LANG=fr` (ou `en_US`, etc.). Si le template est absent ou invalide, Meta renvoie une erreur journalisée dans `notification_attempts` et retentée par le cron — la demande n'est jamais perdue.

## Vérification

`/admin` → **Tester les connexions** envoie un message test réel vers `WHATSAPP_TO`. Vérifier la réception sur le téléphone.

## Coût

Meta facture les conversations par catégorie (service/utility/marketing). Les notifications transactionnelles rentrent souvent dans « utility » ; premier millier de conversations gratuit/mois selon les pays. Vérifier la tarification en cours sur developers.facebook.com.
