# FootLord — choix du système de jeu

Reverse de `components/lineup/dialog_module.gd`.

## 1. Fonctionnement FootLord

Le sélecteur de système est une fenêtre simple :

- une grille de systèmes, **5 colonnes en paysage** et 3 en portrait ;
- chaque case contient uniquement le nom du système ;
- le système actuel est surligné ;
- on sélectionne une case, puis on appuie sur **Confirmer** ;
- aucun sous-titre ni description ne vient encombrer la grille.

## 2. Ce qui a été repris dans EFM

L'ancien sélecteur affichait 20 grandes cartes avec un sous-titre, sur
4 colonnes, ce qui donnait une fenêtre étroite et longue.

Le nouveau sélecteur reprend FootLord :

- fenêtre élargie à **760 px** ;
- grille de **5 colonnes** en paysage (3 sur petit écran) ;
- seulement le **nom du système** dans chaque case ;
- système actuel surligné avec la mention « Actuel » ;
- sélection puis bouton **Appliquer** ;
- bouton **Annuler** ;
- fonctionne aussi depuis l'avant-match (Tactique → Changer).

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | `openFormations`, `renderFormations`, `applyFormation` |
| `css/game.css` | largeur de la fenêtre des systèmes |
| `docs/footlord-formations.md` | ce document |
