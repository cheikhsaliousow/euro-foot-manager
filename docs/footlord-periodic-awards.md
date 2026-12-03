# FootLord — récompenses périodiques

Reverse de `periodic_awards_helper.gd` (`run_week`, `_best_eleven`,
`_best_player`).

## 1. Fonctionnement FootLord

- Après chaque période de matchs, FootLord élit :
  - un **joueur de la semaine** ;
  - une **équipe de la semaine** au format 1 gardien, 4 défenseurs,
    3 milieux et 3 attaquants.
- Le classement combine la note du match, les buts et les passes
  décisives.
- Une seule équipe est conservée par semaine ; l'historique est
  archivé.
- Les récompenses de fin de saison (Ballon d'Or, équipe-type) restent
  séparées.

## 2. Ce qui a été repris dans EFM

- Après chaque **journée de championnat**, EFM calcule :
  - les notes des joueurs de votre équipe à partir du match ;
  - une note cohérente pour les joueurs des clubs IA ;
  - le **joueur de la semaine** ;
  - l'**équipe de la semaine** (1-4-3-3).
- Le calcul hebdomadaire utilise : note + 0,5 × buts + 0,25 × passes.
- Les performances sont aussi cumulées par mois. Au changement de mois,
  EFM élit le **joueur du mois** :
  - moyenne des notes du mois ;
  - + 0,5 × buts ;
  - + 0,25 × passes.
- Le dernier mois de la saison est attribué à la fin de la saison.
- L'écran **Récompenses** affiche :
  - un sélecteur des dernières journées ;
  - le joueur et l'équipe de la semaine ;
  - le **joueur du mois** avec ses statistiques et l'historique des mois.
- L'historique des semaines est remis à zéro à la nouvelle saison ;
  l'historique des mois est conservé.
- Le palmarès de fin de saison reste affiché en dessous.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | notes par journée, joueur et équipe de la semaine |
| `js/ui.js` | panneau Équipe de la semaine dans Récompenses |
| `docs/footlord-periodic-awards.md` | ce document |
