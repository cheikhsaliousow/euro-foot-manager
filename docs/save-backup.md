# Sauvegarde — copie de sécurité automatique

La sauvegarde du téléphone est la priorité absolue. En plus de la
sauvegarde principale `efm.save.v1`, le jeu conserve désormais une
copie de secours `efm.save.v1.bak`.

## Fonctionnement

- À chaque démarrage, la sauvegarde principale est validée puis
  recopiée dans la copie de secours.
- Si la sauvegarde principale est **absente** ou **illisible**, la
  copie de secours est chargée et réinstallée automatiquement comme
  sauvegarde principale.
- La copie de secours n'est créée que si la sauvegarde fait moins de
  2 Mo, afin de ne jamais saturer le stockage du WebView.
- Si la sauvegarde principale dépasse 2 Mo, l'ancienne copie est
  supprimée pour laisser la place à la sauvegarde réelle.
- La suppression volontaire d'une carrière efface les deux clés.

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | `load`, `save`, `clearSave` |
| `docs/save-backup.md` | ce document |
