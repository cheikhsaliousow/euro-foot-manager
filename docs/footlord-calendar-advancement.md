# FootLord — calendrier et avancement du temps

Reverse engineering de `screens/home_screen.gd`,
`screens/team_calendar_screen.gd` et
`components/dialogs/simulation_dialog/simulation_dialog.gd`.

## 1. Affichage du calendrier

### Accueil FootLord

L’accueil ne montre pas une grille mensuelle. Il montre une **bande
horizontale de prochains matchs** :

- date courte ;
- logo de l’adversaire ;
- nom de l’adversaire ;
- icône domicile / extérieur.

Un appui ouvre l’écran calendrier complet.

### Écran calendrier FootLord

L’écran `team_calendar_screen.gd` est une **liste**, pas un mois :

```text
RÉSULTATS
  [match joué] [match joué] ...

À VENIR
  [prochain match] [match suivant] ...
```

Chaque ligne `MatchRow` affiche :

- les deux équipes ;
- leurs logos ;
- le score si le match est joué ;
- la compétition ;
- la date ;
- le score cumulé sur deux tours si nécessaire.

Un bouton **Quick Sim** permet de simuler une période (1 mois, 3 mois,
jusqu’à l’hiver, fin de saison).

### EFM

EFM propose maintenant :

- une bande **Prochains matchs** sur l’accueil, avec date, adversaire,
  domicile/extérieur ;
- un écran calendrier avec deux modes :
  - **Liste** (par défaut) : résultats puis échéances à venir ;
  - **Mois** : la grille mensuelle existante ;
- le score des matchs joués dans la liste ;
- le panneau Mercato et le bouton **Avancer**.

## 2. Avancement du temps

### FootLord

Le bouton **Continuer** ouvre `SimulationDialog` :

- titre « Simulation » ;
- date courante ;
- bande horizontale de jours entre la date actuelle et la cible ;
- chaque jour indique match, mercato ouvert/fermé, fin de saison ;
- le jour courant est surligné, les jours passés sont atténués ;
- bouton **Arrêter** ;
- la simulation s’arrête à la cible (match, fenêtre de transfert, offre).

### EFM avant

L’ancien `continueTime` animait la date sur l’accueil avec un jour toutes les
**900 ms**, sans écran de simulation. Pour 30 jours, cela faisait 27 secondes
d’attente sans retour visuel clair.

### EFM maintenant

Nouvelle fenêtre `#sim-modal` :

- titre « Avancement du calendrier » ;
- date du jour simulé ;
- bande de jours avec repères **J1**, **COUPE**, **MERCATO**, **FIN** ;
- jour courant surligné, jours passés atténués ;
- barre de progression ;
- bouton **Arrêter** ;
- un jour toutes les **100 ms** ;
- durée minimale de **1,25 s** pour que le trajet reste visible ;
- arrêt immédiat possible, puis sauvegarde à la date atteinte.

## 3. Tests téléphone

Sur le TECNO KE5, écran 800 × 360 :

| Test | Résultat |
|---|---|
| Accueil | 6 cartes « Prochains matchs » |
| Calendrier | modes Liste / Mois, résultats et à venir |
| Simulation | 5 jours affichés, du 22 au 26 août |
| Repères | J1, COUPE sur le dernier jour |
| Arrêt | arrêt au 24 août, modal fermée, date sauvegardée |
| Fin | arrivée au 26 août, modal fermée |
| Sauvegarde | restaurée à l’octet près après tests |

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | bande accueil, liste/mois, simulation |
| `css/result.css` | fenêtre et bande de simulation |
| `css/game.css` | cartes « Prochains matchs » |
| `index.html` | modale de simulation |
| `docs/footlord-calendar-advancement.md` | ce document |
