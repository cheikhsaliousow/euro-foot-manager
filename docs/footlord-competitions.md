# Compétitions : Apertura/Clausura, groupes, coupes et continents

## 1. Apertura / Clausura

Les championnats FootLord de type `apertura_clausura` (Argentine, Mexique,
Paraguay, Pérou, Uruguay, Venezuela…) sont maintenant joués en deux phases :

- les fixtures sont coupées en deux moitiés ;
- l’onglet **Classement** propose **Général / Apertura / Clausura** ;
- chaque phase a son propre classement ;
- à la fin de la saison, les deux premiers de chaque phase jouent une
  **finale Apertura / Clausura** ;
- le vainqueur reçoit une prime et une entrée dans l’historique.

Ce n’est pas encore un championnat avec reset complet des points au milieu de
saison, mais les deux tableaux, les qualifiés et la finale existent.

## 2. Groupes et barrages

Les championnats FootLord à groupes sont séparés en groupes jouables :

```text
IT3    it3a / it3b / it3c
E3G    e3ga / e3gb
ARG2   arg2a / arg2b
IN2    in2a / in2b
MLS1   mls1a / mls1b
```

À la fin de la saison, les 4 premiers du groupe du joueur et les 4 premiers
des groupes voisins (qualifiés par niveau) disputent des **barrages** :

- 8, 12 ou 16 équipes ;
- tours préliminaires si nécessaire ;
- quarts, demi-finales, finale ;
- vainqueur enregistré dans l’historique et prime.

Les barrages sont visibles dans le Classement après la dernière journée.

## 3. Coupes nationales

Les 66 pays du monde EFM ont maintenant une coupe nationale :

- 10 coupes historiques avec leur vrai nom ;
- 56 nouvelles coupes avec un nom réel quand il est connu
  (Copa Argentina, Copa do Brasil, King Cup, US Open Cup…) ;
- un nom générique « Coupe nationale · Pays » sinon.

La coupe du pays du joueur reste **jouable tour par tour**. Les autres coupes
sont simulées en arrière-plan à la fin de la saison pour éviter de calculer
des milliers de matchs sur mobile.

L’écran Coupes affiche :

- les onglets des compétitions principales ;
- un sélecteur avec les **68 compétitions** (66 coupes + 2 coupes de la Ligue) ;
- le vainqueur et l’état de chaque coupe.

## 4. Compétitions continentales de clubs

Trois nouvelles compétitions sont présentes :

| Compétition | Continent | Équipes | Prime |
|---|---|---:|---:|
| CAF Champions League | Afrique | 16 | 6 M€ |
| CONMEBOL Libertadores | Amérique du Sud | 16 | 8 M€ |
| AFC Champions League | Asie | 16 | 6 M€ |

Elles sont accessibles depuis **Plus → Monde**.

- les 16 meilleurs clubs du continent sont qualifiés ;
- phase finale à élimination directe ;
- aller-retour jusqu’en demi-finale, finale sèche ;
- calendrier dédié (février → mai) ;
- le club du joueur joue ses tours avec le bouton **Jouer le tour** ;
- les compétitions sans club du joueur sont simulées automatiquement ;
- vainqueur, prime et historique sont enregistrés.

## 5. Performances

Tests desktop avec les nouveaux systèmes :

| Cas | Résultat |
|---|---:|
| Saison complète ARGC (Apertura/Clausura) | **1,95 s** |
| Saison complète IT3A (groupes + barrages) | **2,94 s** |
| Nouvelle carrière mobile avec 68 coupes | **0,71 s** après le clic |
| Démarrage mobile à chaud | **1,62 s** |
| Coupes dans l’état | **68** |
| Compétitions continentales | 3 × 16 clubs |
| Sauvegarde DZ1 avec 68 coupes | **2,05 Mo** |
| Sélecteur de coupes | 68 options, 7 onglets rapides |
| Sauvegarde | pas de joueurs supplémentaires, uniquement les tableaux et historiques |

Les simulations de saison complète restent ponctuelles. En jeu normal, un
tour de coupe ou de continent ne simule que les matchs du tour.

## 6. Limites restantes

- Pas encore de montée/descente réelle entre divisions : les barrages de
  groupe désignent un vainqueur et une prime, sans déplacer le club.
- L’Apertura et le Clausura ne réinitialisent pas les points du classement
  général ; les deux tableaux sont séparés pour l’affichage et la finale.
- Les compétitions continentales sont des tableaux à 16, pas une phase de
  groupes complète.
- Les coupes des autres pays sont décidées en fin de saison, sans historique
  tour par tour.
- Pas encore de CONCACAF Champions Cup.

## 7. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | formats de ligue, barrages, coupes, compétitions continentales |
| `js/cups.js` | 66 coupes nationales + coupes de la Ligue |
| `js/ui.js` | onglets Apertura/Clausura, barrages, écran Monde, sélecteur de coupes |
| `js/data-footlord-world.js` | format et groupe d’origine |
| `docs/footlord-competitions.md` | ce document |
