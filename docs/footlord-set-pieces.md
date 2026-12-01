# FootLord — tireurs de coups de pied arrêtés

Reverse de `tactics_screen.gd` (onglets « Rôles ») et des phases
arrêtées de `match_engine.gd`.

## 1. Fonctionnement FootLord

L’écran Tactique contient quatre listes de rôles, ordonnées :

- **capitaine** (1 joueur, sélection auto possible) ;
- **tireurs de penalty** (5 maximum) ;
- **tireurs de coup franc** (5 maximum) ;
- **tireurs de corner** (5 maximum).

Le classement des joueurs pour chaque rôle suit des qualités précises :

- penalty : (TIR + 2 × valeur du joueur) / 3 ;
- coup franc : TIR ;
- corner : PAS ;
- capitaine : score de leadership.

Le premier joueur disponible sur le terrain prend le coup de pied
arrêté. En cas de sortie ou d’absence, on passe au suivant de la liste.

Les buts sur penalty, coup franc direct ou corner sont crédités au
tireur (et le centreur est crédité de la passe décisive sur corner).

## 2. Ce qui a été repris dans EFM

- Nouveau panneau **Tireurs** dans l’écran Tactique :
  - trois listes ordonnées (penalty, coup franc, corner), 5 joueurs
    maximum chacune ;
  - ajout d’un joueur via une liste déroulante, retrait par la croix ;
  - les gardiens sont exclus ;
  - listes remplies automatiquement avec les meilleurs joueurs du
    groupe selon TIR / PAS / note globale.
- Les listes sont filtrées à l’effectif et aux joueurs disponibles
  (blessés écartés) à chaque affichage.
- Pendant un match :
  - le premier tireur disponible s’occupe des penalties et coups
    francs directs ;
  - le corner est attribué au premier tireur de corner ;
  - une part des buts est transformée en but sur penalty (~8 %), coup
    franc direct (~7 %) ou corner (~9 %), avec le bon buteur et le bon
    passeur.
- Le fil du match affiche « sur penalty », « sur coup franc direct »
  ou « sur corner » et « Corner de … ».

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | listes de tireurs, choix du tireur, buts sur phases arrêtées |
| `js/ui.js` | panneau Tireurs, fil du match |
| `docs/footlord-set-pieces.md` | ce document |
