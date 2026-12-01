# FootLord — fin de saison

Reverse de `end_of_season_screen.gd`, `academy_retirements_screen.gd`,
`academy_scouts_screen.gd`, `loan_redemption_screen.gd` et
`club_welcome_screen.gd`.

## 1. Déroulé FootLord

La fin de saison est une **suite d’étapes**, pas un bouton unique :

1. **Bilan de la saison** : classement, résultats, calendrier, meilleurs
   joueurs, équipe-type, podium des compétitions, récompenses mondiales.
2. **Options d’achat** : les joueurs prêtés avec option ou obligation
   sont conservés ou retournent dans leur club.
3. **Académie** : les jeunes de plus de 21 ans sont promus ou libérés.
4. **Nouveaux jeunes scannés** : les recrues du centre de formation.
5. **Bilan du conseil** : confiance, contrat, objectif, budget.
6. **Nouvelle saison** : accueil du club, objectif, amicaux.

## 2. Ce qui a été repris dans EFM

Un assistant **Fin de saison** remplace le lancement direct :

- **Étape 1 — Bilan** : classement, points, bilan V-N-D, objectif
  atteint ou manqué, prime de classement, meilleur buteur, meilleur
  gardien.
- **Étape 2 — Options d’achat** : liste cochable des prêts avec option,
  budget et taille de l’effectif ; les joueurs non cochés rentrent.
- **Étape 3 — Académie** : jeunes de plus de 21 ans, avec **Promouvoir**
  ou **Libérer**. L’étape disparaît quand tout est réglé.
- **Étape 4 — Conseil** : confiance, fin de contrat, budget, effectif,
  prochaine saison, objectif, statut du manager.
- Bouton **Lancer la saison** : applique les choix, remet le calendrier
  au 1er juillet, recalcule l’objectif et relance les amicaux.
- Les étapes vides sont automatiquement ignorées.
- Le manager sans contrat est renvoyé vers l’espace Carrière avant de
  pouvoir lancer la saison.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | assistant fin de saison (4 étapes) |
| `index.html` | fenêtre dédiée |
| `docs/footlord-end-of-season.md` | ce document |
