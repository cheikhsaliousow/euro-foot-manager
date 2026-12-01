# FootLord — historique des transferts

Reverse de `team_transfers_screen.gd` (onglets « Achetés » / « Vendus »,
navigation par saison) et de l’onglet « Deals » de
`transfers_screen.gd`.

## 1. Fonctionnement FootLord

Chaque club conserve l’historique de ses mouvements :

- **Achetés** : joueurs arrivés, avec le club vendeur et l’indemnité ;
- **Vendus** : joueurs partis, avec le club acheteur et l’indemnité ;
- navigation **année par année** ;
- les prêts et les agents libres figurent aussi dans les mouvements.

L’écran est accessible depuis la fiche du club.

## 2. Ce qui a été repris dans EFM

- Nouvel historique `transferHistory` dans la sauvegarde.
- Enregistrement automatique de chaque mouvement :
  - transfert entrant (indemnité, club vendeur) ;
  - transfert sortant (indemnité, club acheteur) ;
  - prêt entrant et prêt sortant ;
  - signature d’un agent libre.
- Nouveau panneau **Transferts** dans **Mon club → Histoire** :
  - sélecteur de saison ;
  - section **Arrivées** et section **Départs** ;
  - poste, note, club d’origine/destination, type de mouvement et
    indemnité ;
  - couleur verte pour les rentrées d’argent, rouge pour les dépenses.
- L’historique est limité aux 400 derniers mouvements.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | enregistrement des mouvements, filtres par saison |
| `js/ui.js` | panneau Transferts dans l’onglet Histoire |
| `docs/footlord-transfer-history.md` | ce document |
