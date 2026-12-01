# FootLord — histoire du club

Reverse de `team_historic_screen.gd`, `hall_of_fame_screen.gd`,
`team_of_week_screen.gd` et `hub_rankings.gd`.

## 1. Fonctionnement FootLord

Chaque club conserve :

- ses **saisons** (classement, points, buts, prime) ;
- ses **records** (meilleur classement, plus large victoire, plus
  lourde défaite, meilleur buteur) ;
- son **Hall of Fame** (légendes du club avec matchs, buts, note) ;
- une **équipe-type** de la saison ;
- son **palmarès** (championnats, coupes).

## 2. Ce qui a été repris dans EFM

Nouvel onglet **Histoire** dans « Mon club » :

- **Records du club** :
  - meilleur classement et saison ;
  - nombre de trophées ;
  - plus large victoire et plus lourde défaite (adversaire inclus) ;
  - meilleur buteur de la saison ;
  - joueur avec le plus de matchs.
- **Équipe-type de la saison** : 1 gardien, 4 défenseurs,
  3 milieux, 3 attaquants, sélectionnés sur la note moyenne du
  championnat (minimum 5 matchs).
- **Hall of Fame** : les 10 meilleures légendes du club, alimentées à
  chaque fin de saison (matchs, buts, passes, note moyenne).

Les légendes sont calculées à la fin de saison à partir du temps de jeu,
des buts, des passes et des notes, et conservées saison après saison.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | records, légendes, équipe-type |
| `js/ui.js` | onglet Histoire du club |
| `docs/footlord-club-history.md` | ce document |
