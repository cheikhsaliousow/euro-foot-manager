# Compétitions et renouvellement des effectifs

## 1. Montée et descente réelles

La pyramide du pays du joueur est maintenant jouée avec une vraie composition
de divisions :

- `state.divisions` mémorise les clubs de chaque division du pays ;
- à la fin de la saison, les 3 derniers d’une division descendent et les
  3 premiers de la division inférieure montent ;
- les clubs échangent réellement de division ;
- le club du joueur change de championnat, d’objectif et de calendrier ;
- les effectifs de toute la pyramide nationale sont conservés.

Exemple testé :

```text
en2 (Championship) 24e  →  gb3 (League One)
en2 1er              →  en (Premier League)
gb3 1er              →  en2 (Championship)
```

Les niveaux découpés en groupes (`it3a/b/c`, `e3ga/b`, `arg2a/b`, MLS)
restent hors pyramide pour éviter de mélanger plusieurs groupes dans une
même division.

## 2. Apertura / Clausura

Les championnats `apertura_clausura` ont maintenant deux phases réellement
séparées :

- le classement **Phase en cours** affiche l’Apertura puis le Clausura ;
- au passage au Clausura, les points repartent de zéro ;
- les onglets **Apertura**, **Clausura** et **Année** permettent de comparer ;
- une news annonce la remise à zéro ;
- les deux vainqueurs disputent la finale Apertura / Clausura.

## 3. Coupes nationales

Les 66 pays ont une coupe nationale :

- 10 coupes historiques avec leur vrai nom ;
- 56 coupes FootLord avec un nom réel quand il est connu ;
- un sélecteur de 68 compétitions (66 coupes + 2 coupes de la Ligue).

La coupe du pays du joueur reste jouable tour par tour. Les autres coupes ne
sont plus décidées par un simple tirage : chaque tour est réellement simulé
(préliminaires, byes, quarts, demi-finales, finale) avec un modèle allégé pour
ne pas charger les effectifs des autres pays.

## 4. Compétitions continentales de clubs

Quatre compétitions sont disponibles dans **Plus → Monde** :

| Compétition | Continent | Clubs | Groupes | Prime |
|---|---|---:|---:|---:|
| CAF Champions League | Afrique | 32 | 8 × 4 | 6 M€ |
| CONMEBOL Libertadores | Amérique du Sud | 32 | 8 × 4 | 8 M€ |
| AFC Champions League | Asie | 32 | 8 × 4 | 6 M€ |
| CONCACAF Champions Cup | Amérique du Nord | 32 | 8 × 4 | 5 M€ |

Déroulement :

- 32 meilleurs clubs du continent ;
- 8 groupes de 4, 6 journées ;
- les 2 premiers de chaque groupe passent en 1/8 ;
- 1/8, quarts et demi-finales en aller-retour ;
- finale sèche ;
- calendrier février → mai, avant la fin de la saison ;
- le club du joueur joue ses journées avec **Jouer la journée** ;
- les compétitions sans club du joueur sont simulées automatiquement ;
- les tours non joués sont simulés à la fin de la saison pour que la
  compétition soit toujours terminée ;
- tableaux de groupes, résultats et historique sont affichés.

## 5. Retraites et nouveaux jeunes

Le modèle FootLord a été repris :

```text
33 ans : 10 %     34 ans : 18 %     35 ans : 30 %
36 ans : 45 %     37 ans : 60 %     38 ans : 75 %
39 ans : 90 %     40 ans : 100 %
```

La retraite est vérifiée à l’expiration du contrat, pas automatiquement à un
âge fixe.

- les clubs IA remplacent immédiatement chaque retraité par un jeune du même
  rôle (16–19 ans, contrat de 4 ans, valeur proche de l’équipe) ;
- le club du joueur reçoit une news avec les retraités ;
- un jeune du centre de formation arrive pour chaque retraité ;
- si l’effectif passe sous 20 joueurs, le centre de formation est complété ;
- les jeunes de l’académie de 20 ans et plus sont promus ou libérés ;
- tous les clubs de la pyramide nationale sont maintenus à au moins
  20 joueurs.

Les noms des retraités ne sont pas réutilisés pour les nouveaux jeunes.

## 6. Performances mesurées

| Cas | Résultat |
|---|---:|
| Saison complète EN2 (46 journées, 68 coupes, 4 continentales) | **1,85 s** desktop |
| Nouvelle saison après montée/descente | **0,80 s** |
| Nouvelle carrière mobile avec 68 coupes | **0,71 s** après le clic |
| Démarrage mobile à chaud | **1,62 s** |
| Sauvegarde DZ1 avec 68 coupes | **2,05 Mo** |
| Sauvegarde après 3 saisons | environ **2,5 Mo** |
| Coupes simulées | 68 / 68 avec vainqueur |
| Compétitions continentales | 4 × 32 clubs |

## 7. Limites restantes

- Les divisions découpées en groupes ne participent pas encore à la
  montée/descente.
- Les barrages de groupe désignent un vainqueur mais ne déplacent pas encore
  le club.
- Les coupes des autres pays n’enregistrent pas leur historique tour par tour
  dans la sauvegarde (seul le vainqueur et le tour atteint sont conservés).
- Les compétitions continentales utilisent les 32 meilleurs clubs par
  réputation, sans qualification par pays.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | pyramide, montée/descente, phases, coupes, continents, retraites |
| `js/data.js` | composition dynamique des divisions (`setActiveClubs`) |
| `js/cups.js` | 66 coupes nationales + coupes de la Ligue |
| `js/ui.js` | onglets Apertura/Clausura, groupes continentaux, fin de saison |
| `docs/footlord-competitions.md` | ce document |
