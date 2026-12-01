# FootLord — préparation, amicaux et coupes

Reverse engineering de `preseason_friendlies.gd`,
`preseason_friendlies_pick_screen.gd`,
`team_calendar_screen.gd` et de la qualification européenne.

## 1. Matchs amicaux de préparation

FootLord crée **3 matchs amicaux** au début d’une carrière / d’une saison :

- compétition `FR` ;
- dates avant le championnat ;
- l’utilisateur peut choisir l’adversaire de chaque match ;
- les matchs se jouent normalement ;
- ils ne comptent pas dans le classement.

L’écran de choix permet de parcourir les nations, les ligues et les clubs,
puis de remplacer l’adversaire prévu.

## 2. Ce qui a été repris dans EFM

À la création d’une carrière et à chaque nouvelle saison :

- **3 amicaux** sont générés automatiquement ;
- dates : **12, 19 et 26 juillet** ;
- adversaires proches du niveau du club ;
- alternance domicile / extérieur ;
- panneau **Matchs amicaux** sur l’accueil ;
- bouton **Changer d’adversaire** disponible avant le match ;
- bouton **Jouer l’amical** quand la date est atteinte ;
- événements visibles dans le calendrier ;
- match joué dans l’écran de match classique ;
- aucun impact sur le classement, les statistiques de championnat ou les
  compétitions officielles.

Les amicaux sont aussi des arrêts du calendrier : **Continuer** s’arrête à
leur date.

## 3. Coupes et LDC pour un top club

Dans FootLord, choisir un top club donne directement :

- la Ligue des champions ;
- la coupe nationale ;
- éventuellement la coupe de la Ligue.

EFM contenait déjà ces compétitions, mais l’avancement ne vérifiait que le
**championnat**. Il pouvait donc passer une date de coupe sans la jouer.

Correction apportée :

```text
dueMatchInfo(state) vérifie :
- amical ;
- championnat ;
- coupe nationale ;
- coupe de la Ligue ;
- Ligue des champions ;
- Ligue Europa ;
- compétitions continentales.
```

Résultat :

- l’accueil affiche **Match à jouer** avec le bon libellé ;
- le bouton devient **Jouer la coupe / la LDC / l’amical** ;
- **Continuer** refuse d’avancer tant qu’un match est dû ;
- le calendrier et la fiche du club restent cohérents.

Test sur la sauvegarde Arsenal :

- Arsenal est bien dans la **LDC** (36 équipes) ;
- Arsenal est bien dans la **FA Cup** (`en`) ;
- l’EFL Cup du 12 août était en retard et bloquait l’avancement ;
- elle est maintenant détectée et jouable.

## 4. Forfait

Un forfait produit désormais la même fiche d’après-match qu’un match normal :

- score **0-3** ;
- verdict **Forfait** ;
- aucun homme du match ;
- résultats de la journée ;
- classement ;
- bouton Continuer.

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | amicaux, `dueMatchInfo`, forfait |
| `js/ui.js` | panneau amicaux, actions, après-match forfait |
| `docs/footlord-preseason-cups.md` | ce document |
