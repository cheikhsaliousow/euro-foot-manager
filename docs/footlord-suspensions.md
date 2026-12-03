# FootLord — cartons et suspensions

Reverse de `player.gd` (`apply_suspension`, `tick_suspension`,
`is_suspended`) et de `match_engine.gd` (traitement des cartons).

## 1. Fonctionnement FootLord

- Un **carton rouge direct** entraîne **2 matchs** de suspension.
- Un **second carton jaune** dans le même match entraîne **1 match**.
- Le joueur suspendu est retiré des compositions et ne peut pas être
  aligné.
- La suspension est décomptée à chaque match de son club.
- La suspension est stockée **par compétition** : un rouge en
  championnat ne prive pas le joueur de la coupe, et inversement.
- La suspension est remise à zéro au changement de saison.

## 2. Ce qui a été repris dans EFM

- Nouveau champ `suspended` (objet `compétition → matchs restants`).
- Carton rouge : 1 ou 2 matchs selon qu'il s'agit d'un rouge direct
  (65 %) ou d'un second jaune (35 %).
- Les joueurs suspendus sont exclus, **pour la compétition concernée** :
  - de la composition automatique ;
  - du banc ;
  - du onze envoyé en match.
- Après chaque match, seules les suspensions de cette compétition sont
  décrémentées.
- Un carton rouge crée une **annonce dans la messagerie** avec le nom
  de la compétition.
- Affichage du détail par compétition :
  - dans l'effectif ;
  - sur la fiche joueur ;
  - dans la liste des indisponibles avant-match.
- Compétitions suivies : championnat, coupe nationale, Ligue des
  champions, Ligue Europa, Supercoupe, compétitions continentales,
  barrages et sélections.
- Impossible de placer un joueur suspendu dans le onze.
- Remise à zéro des suspensions à la nouvelle saison.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | compteur, application, décrément, compositions |
| `js/ui.js` | statuts, indisponibles, onglet match |
| `docs/footlord-suspensions.md` | ce document |
