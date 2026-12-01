# Sélections nationales : effectifs à la demande

## 1. Reverse engineering FootLord

FootLord calcule la force d’une sélection à partir de ses meilleurs joueurs
(`WorldCupHelper.compute_strengths`, `national_lineup_values`). La Coupe du
monde utilise 48 équipes et 12 groupes de 4. Les compétitions continentales
de nations reprennent la logique de groupes de `IntCup` (`groupes = taille / 4`).

EFM conserve cette force nationale pour calibrer les résultats, mais construit
maintenant un effectif de 23 joueurs à la demande pour obtenir de vrais noms,
buteurs et cartons.

## 2. Construction de l’effectif

Pour chaque nation :

1. les joueurs réels de la base des 45 622 sont filtrés par nationalité ;
2. leur âge est décalé de `saison - 2026` ;
3. les joueurs de plus de 39 ans sont écartés ;
4. leur note baisse après 30 ans ;
5. les joueurs actuels des clubs EFM de cette nationalité sont ajoutés
   (y compris les jeunes générés par le centre de formation) ;
6. des cohortes de nouvelles générations sont générées de façon déterministe
   pour chaque saison, sans être stockées ;
7. les 23 meilleurs sont retenus avec un équilibre par poste
   (2 gardiens minimum, 5 défenseurs, 5 milieux, 3 attaquants).

Les effectifs sont mis en cache en mémoire pour la saison. Ils sont ajoutés
temporairement à `state.players` pendant le match, puis retirés immédiatement.
Ils ne sont donc **jamais enregistrés** dans la sauvegarde.

## 3. Nouvelles générations

Pour éviter que les sélections soient bloquées avec les joueurs de 2026, une
cohorte de 2 à 3 jeunes est générée par nation et par saison. Le nom est pris
dans les noms réels de la nationalité présents dans la base FootLord. Le
potentiel dépend de la force de la nation.

Au fil des saisons :

- les joueurs vieillissent ;
- les anciens sortent après 39 ans ;
- les jeunes progressent jusqu’à 27 ans ;
- de nouveaux noms apparaissent.

## 4. Affichage

Les compétitions se jouent **automatiquement à leur date du calendrier** :
il n’y a plus de bouton « Jouer la journée ». Le joueur ne gère que son club.

Éditions :

```text
CAN              : 2027, 2029, 2031…
Coupe d'Asie     : 2027, 2031, 2035…
Copa América     : 2028, 2032, 2036…
Euro             : 2028, 2032, 2036…
Coupe du monde   : 2030, 2034, 2038…
```

Hors année d’édition, l’écran affiche la prochaine édition.

L’écran **Sélections** affiche :

- les groupes et le tableau final ;
- les résultats de la dernière journée avec les buteurs ;
- les tours précédents avec les buteurs ;
- les cartons restent disponibles dans les événements.

Exemple :

```text
Burkina Faso 2 - 1 Tunisie
20' ⚽ Anis Ben Slimane · 39' ⚽ Arsène Kouassi · 55' ⚽ Arsène Kouassi
```

## 5. Test sur 15 saisons

Test effectué sur 15 saisons complètes, avec les trois compétitions
continentales jouées chaque saison :

| Contrôle | Résultat |
|---|---|
| Saisons simulées | 15 / 15 |
| Effectifs nationaux | 23 / 23 à chaque contrôle |
| Joueurs `nt-` stockés | 0 |
| Nouveaux noms | oui |
| Taille de sauvegarde | 2,18 Mo → 1,70 Mo |
| Erreurs | aucune |

Exemple d’évolution du Burkina Faso :

```text
2026 : Edmond Tapsoba 27 ans / 83
2031 : Edmond Tapsoba 32 ans / 77 · Lohann Zagré 22 ans / 70
2036 : Aboubacar Minoungou 25 ans / 78 · Sacha Camara 23 ans / 76
2041 : Sacha Camara 28 ans / 83 · Cyriaque Konaté 26 ans / 81
```

## 6. Limites

- Le résultat du match reste calibré par la force nationale ; les 23 joueurs
  servent aux compositions et aux événements, pas à recalculer la force.
- Les notes, la possession et les tirs ne sont pas enregistrés dans les
  feuilles de match des sélections.
- Les cohortes sont déterministes et recréées à la demande ; elles ne sont pas
  conservées d’une sauvegarde à l’autre, mais produisent les mêmes noms pour
  une même nation et une même saison.

## 7. Fichiers

| Fichier | Rôle |
|---|---|
| `js/data.js` | index des 45 622 joueurs par nationalité, noms par pays |
| `js/engine.js` | effectifs de 23, cohortes, cache, simulation temporaire |
| `js/ui.js` | résultats et buteurs des sélections |
| `docs/footlord-national-teams.md` | ce document |
