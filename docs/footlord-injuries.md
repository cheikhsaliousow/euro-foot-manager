# FootLord — blessures

Reverse de `player.gd` (`_INJURY_TYPES`, `apply_random_injury`,
`tick_injury`), `match_engine.gd` et `player_screen.gd`.

## 1. Types de blessure

| Blessure | Durée (jours) |
|---|---|
| Élongation musculaire | 5 – 14 |
| Déchirure des ischio-jambiers | 21 – 45 |
| Entorse de la cheville | 10 – 28 |
| Blessure au genou | 30 – 90 |
| Côte froissée | 4 – 10 |
| Commotion cérébrale | 7 – 14 |
| Luxation de l’épaule | 14 – 35 |

La durée est tirée aléatoirement dans la fourchette, puis réduite par la
récupération des installations :
`jours / (1 + récupération / 100)`.

## 2. Causes

Pendant un match, pour chaque joueur sur le terrain :

- **tacle dangereux** (carton rouge) : **7,2 %** ;
- **faute rugueuse** (carton jaune) : **1,5 %** ;
- **contact de jeu** (aucun carton) : **0,75 %**.

La résistance aux blessures des installations divise la probabilité :
`chance / (1 + résistance / 100)`.

Un joueur déjà blessé ne peut pas être blessé de nouveau.

## 3. Ce qui a été repris dans EFM

- 7 types de blessure avec leurs fourchettes de jours.
- Cause enregistrée : tacle dangereux, faute rugueuse ou contact de jeu.
- Date de retour exacte (`injuryEnd`) et jours restants.
- Résistance et récupération issues des 22 installations
  (`first_injury_resistance`, `stadium_injury_resistance`,
  `first_injury_recovery`).
- Fin de blessure automatique quand la date courante atteint la date de
  retour.
- Le joueur blessé est retiré de la composition et remplacé
  automatiquement.
- **Fiche joueur** : type de blessure, durée d’absence, date de retour,
  cause et antécédents (5 dernières blessures).
- **Effectif** : badge `BLESSÉ · 3 semaines` sur la ligne du joueur.
- **Messagerie** : message de type **Effectif** avec le joueur, la
  blessure, la durée, la cause et un bouton **Voir le joueur**.
- Les blessures surviennent en championnat, amical, coupe, Ligue des
  champions, Ligue Europa, compétitions continentales et Supercoupe.
- Anciennes sauvegardes : les blessures numériques (en matchs) sont
  converties en jours avec une date de retour.

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | types, causes, application, guérison, migration |
| `js/ui.js` | badges, fiche joueur, message de blessure |
| `docs/footlord-injuries.md` | ce document |
