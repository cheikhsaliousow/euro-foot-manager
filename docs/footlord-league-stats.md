# FootLord — statistiques du championnat

Reverse de `hub_stats.gd`, `team_standings_screen.gd` et des
classements de buteurs/passeurs.

## 1. Fonctionnement FootLord

Le hub statistiques présente, pour le championnat :

- le **classement** complet ;
- les **meilleurs buteurs** ;
- les **meilleurs passeurs** ;
- les meilleures attaques et défenses.

Les statistiques des clubs IA sont alimentées par la simulation des
matchs, pas seulement par les matchs du joueur.

## 2. Ce qui a été repris dans EFM

- Les matchs IA (`quickResult`) attribuent désormais :
  - une **apparition** aux titulaires probables ;
  - les **buts** aux joueurs offensifs ;
  - les **passes décisives** aux passeurs probables.
- Les matchs du joueur comptabilisent aussi les **passes décisives**
  (identifiant du passeur ajouté aux événements de but).
- L’écran **Classement** affiche deux nouveaux panneaux :
  - **Buteurs** du championnat (top 8, tous clubs) ;
  - **Passeurs** du championnat (top 8, tous clubs).
- Les joueurs de votre club sont marqués « VOUS ».
- Les buteurs/passeurs IA sont éligibles aux récompenses de fin de
  saison (meilleur buteur, meilleur passeur).

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | attribution des stats IA, passes du joueur |
| `js/ui.js` | panneaux Buteurs et Passeurs |
| `docs/footlord-league-stats.md` | ce document |
