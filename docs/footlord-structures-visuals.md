# Infrastructures — 6 visuels par bâtiment

## Règle

Chaque bâtiment possède **6 paliers visuels**, atteints aux niveaux :

| Palier | Niveau requis |
|---|---|
| 1 | 1 |
| 2 | 2 |
| 3 | 3 |
| 4 | 6 |
| 5 | 10 |
| 6 | 15 |

Le palier reste affiché jusqu'au seuil suivant : par exemple, un
bâtiment niveau 8 utilise le palier 4.

## Rendu

Chaque carte d'infrastructure affiche une vignette :

- une **silhouette générée** à partir du bâtiment (graine stable par
  identifiant) : le dessin est donc différent d'un bâtiment à l'autre ;
- le nombre de blocs, de fenêtres, d'antennes et de lumières augmente
  avec le palier ;
- aux paliers 5 et 6, un halo puis une étoile dorée apparaissent ;
- les couleurs suivent la catégorie : académie en vert, entraînement en
  bleu, club en violet, boutique en ambre, stade en rose ;
- l'icône du bâtiment et le libellé **« Palier X / 6 »** sont affichés
  sur la vignette.

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | `structureTier`, `structureVisual` |
| `css/game.css` | styles `.structure-visual` |
| `docs/footlord-structures-visuals.md` | ce document |
