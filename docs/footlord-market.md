# Marché des transferts : modèle FootLord

## 1. Ce que fait FootLord

L’écran Transferts de FootLord n’utilise pas une petite liste fixe : il interroge
la base complète des joueurs avec des filtres, puis pagine les résultats.

- statut « Tous » : tous les joueurs de la base ;
- statut « Transferts » : joueurs avec `transfer_status = 1` ;
- statut « Prêts » : joueurs avec `loan_status = 1` ;
- statut « Agents libres » : joueurs sans club.

La base FootLord contient **45 622 joueurs**. Le marché doit donc pouvoir
afficher jusqu’à 45 622 profils, pas seulement les 420 joueurs locaux d’EFM.

## 2. Implémentation EFM

L’écran Transferts a maintenant deux sources :

```text
Marché local  · 420 joueurs
Marché mondial · 45 622 joueurs
```

### Marché local

- joueurs des divisions du pays du joueur ;
- utilisé pour les négociations habituelles ;
- sauvegarde légère.

### Marché mondial

- chargé à la demande depuis `data-footlord-all.js` ;
- 45 622 joueurs, moins les joueurs déjà dans l’effectif du joueur ;
- filtres : nom, poste, âge, note, potentiel, contrat, nationalité ;
- tri : note, potentiel, prix, âge, valeur ;
- pagination de 24 joueurs par page ;
- prix et salaire calculés avec les formules EFM ;
- bouton **Négocier** identique au marché local.

Le joueur n’est ajouté à la sauvegarde que lorsqu’une négociation est ouverte.
Le reste du marché reste généré à la demande : la sauvegarde ne contient pas
45 000 joueurs.

## 3. Répartition observée

Sur la base complète :

| Statut | Joueurs |
|---|---:|
| Transferts | environ 41 000 |
| Prêts | environ 4 000 |
| Agents libres | environ 470 |
| Total | 45 622 |

Les agents libres sont répartis de façon déterministe pour éviter d’avoir une
liste vide dans certaines parties.

## 4. Performances

- premier chargement du marché mondial : chargement du fichier compact puis
  construction de l’index (environ 3,8 s sur le téléphone de test) ;
- les recherches suivantes sont en mémoire ;
- 24 cartes construites par page ;
- sauvegarde inchangée tant que le joueur n’ouvre pas de négociation.

## 5. Limites

- Le marché mondial ne simule pas encore les négociations des clubs IA pour
  chaque joueur : les prix sont calculés à la demande.
- Les statuts « transfert / prêt / libre » sont déduits des données et non
  stockés joueur par joueur dans la base FootLord.
- Les très gros filtres (nom vide + note basse) parcourent les 45 622 lignes ;
  c’est volontairement limité par la pagination.

## 6. Fichiers

| Fichier | Rôle |
|---|---|
| `js/data-footlord-all.js` | base compacte des 45 622 joueurs |
| `js/ui.js` | marché local/mondial, filtres, cartes et négociation |
| `js/engine.js` | prix, salaires, entrées de marché |
| `docs/footlord-market.md` | ce document |
