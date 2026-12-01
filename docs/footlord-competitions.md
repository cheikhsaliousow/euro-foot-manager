# Compétitions et renouvellement des effectifs

## 1. Montée et descente réelles

La pyramide du pays du joueur est maintenant jouée avec une vraie composition
de divisions :

- `state.divisions` mémorise les clubs de chaque division du pays ;
- à la fin de la saison, les 3 derniers d’un niveau descendent et les
  3 premiers du niveau inférieur montent ;
- les clubs échangent réellement de division ;
- le club du joueur change de championnat, d’objectif et de calendrier ;
- les effectifs de toute la pyramide nationale sont conservés.

Les niveaux découpés en groupes participent aussi à la pyramide :

- `it3a/b/c`, `e3ga/b`, `arg2a/b`, `in2a/b` : un promu par groupe ;
- le niveau supérieur répartit ses relégués dans les groupes ;
- les tailles de groupes restent stables ;
- les barrages de groupe restent en plus comme trophée de fin de saison.

Exemple testé :

```text
it3a 1er  → it2 (Serie B)
it2 20e   → it3c (Serie C — Groupe C)
arg2a 1er → argc (Liga Profesional)
argc 30e  → arg2b (Primera Nacional — Groupe B)
```

### Barrages de promotion

Pour les niveaux à ligue unique :

- 2 montées automatiques ;
- les 3e, 4e, 5e et 6e disputent un barrage ;
- demi-finales 3e–6e et 4e–5e, puis finale ;
- le vainqueur prend la 3e place de montée ;
- les 3 derniers du niveau supérieur descendent.

Le club du joueur joue son barrage **match par match** :

- le match est proposé dans le Classement et sur l’écran d’accueil ;
- demi-finale puis finale, avec le résultat affiché ;
- la saison suivante est bloquée tant que le barrage n’est pas joué ;
- les autres matchs du tableau sont simulés automatiquement.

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

Chaque coupe conserve son **historique complet tour par tour** sous forme
compacte. L’écran Coupes affiche, pour la coupe sélectionnée, les résultats de
chaque tour, les **buteurs** et les **cartons** (minutes, buteurs, jaunes et
rouges), y compris pour les autres pays. Les feuilles de match détaillées des
autres pays restent volontairement compactes pour ne pas alourdir la
sauvegarde.

## 4. Compétitions continentales de clubs

Quatre compétitions sont disponibles dans **Plus → Monde** :

| Compétition | Continent | Clubs | Groupes | Prime |
|---|---|---:|---:|---:|
| CAF Champions League | Afrique | 32 | 8 × 4 | 6 M€ |
| CONMEBOL Libertadores | Amérique du Sud | 32 | 8 × 4 | 8 M€ |
| AFC Champions League | Asie | 32 | 8 × 4 | 6 M€ |
| CONCACAF Champions Cup | Amérique du Nord | 32 | 8 × 4 | 5 M€ |

La qualification se fait désormais par **places de pays**, puis par
classement des clubs à l’intérieur du pays :

```text
CAF      : Égypte 6, Maroc 6, Afrique du Sud 5,
           Algérie 5, Tunisie 5, Nigeria 5
CONMEBOL : Argentine 6, Brésil 6, Colombie 4, Équateur 4,
           Pérou 3, Chili 3, Paraguay 2, Uruguay 2,
           Bolivie 1, Venezuela 1
AFC      : Arabie saoudite 4, Japon 4, Qatar 3, Émirats 3,
           Thaïlande 3, Iran 3, Australie 3, Corée du Sud 3,
           Malaisie 2, Indonésie 2, Chine 1, Inde 1
CONCACAF : Mexique 16, États-Unis 16
```

Ces places sont **dynamiques** : à la fin de chaque saison, chaque pays reçoit
des points de coefficient (1 pour la participation, puis 2/3/4/5 selon le tour
atteint, 6 pour le vainqueur). Le coefficient est la **somme des cinq
dernières saisons**, comme le coefficient UEFA : les points plus anciens
sortent après cinq ans. Les 32 places sont ensuite redistribuées au prorata
des coefficients, avec au moins une place par pays. Les places initiales
ci-dessus servent de base.

Déroulement :

- 32 clubs qualifiés par pays ;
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

## 5. Sélections nationales

Les compétitions de nations utilisent maintenant les formats réels :

| Compétition | Équipes | Groupes | Qualification | Premier tour |
|---|---:|---:|---|---|
| Euro | 24 | 6 × 4 | 2 premiers + 4 meilleurs troisièmes | 8es |
| Copa América | 16 | 4 × 4 | 2 premiers | Quarts |
| CAN | 24 | 6 × 4 | 2 premiers + 4 meilleurs troisièmes | 8es |
| Coupe d’Asie | 24 | 6 × 4 | 2 premiers + 4 meilleurs troisièmes | 8es |
| Coupe du monde | 48 | 12 × 4 | 2 premiers + 8 meilleurs troisièmes | 16es |

Les sélections nationales ont maintenant un **effectif de 23 joueurs
reconstruit à la demande** depuis la base des 45 622 joueurs :

- les meilleurs joueurs de la nationalité sont sélectionnés ;
- les joueurs vieillissent avec la saison (âge + décalage, déclin après 30 ans) ;
- les joueurs actuels des clubs, y compris les jeunes générés par EFM, sont inclus ;
- de nouvelles générations sont créées automatiquement pour chaque nation et chaque saison, sans être stockées ;
- les compositions, buteurs et cartons utilisent donc de vrais noms ;
- les effectifs sont mis en cache en mémoire pour la saison puis retirés de la sauvegarde après le match.

La force nationale reste utilisée pour calibrer le résultat du match ; les
23 joueurs servent surtout aux noms, aux compositions et aux buteurs.

### Déclenchement automatique

Les compétitions internationales ne se déclenchent plus avec un bouton :
elles se jouent **automatiquement quand leur date arrive dans le calendrier**.

```text
CAN / Coupe d'Asie : janvier-février de l'année de l'édition
Copa América / Euro : mai de l'année de l'édition
Coupe du monde : mai de l'année de l'édition
```

Éditions présentes dans une carrière commençant en 2026 :

| Compétition | Éditions |
|---|---|
| CAN | 2027, 2029, 2031, 2033… |
| Coupe d'Asie | 2027, 2031, 2035… |
| Copa América | 2028, 2032, 2036… |
| Euro | 2028, 2032, 2036… |
| Coupe du monde | 2030, 2034, 2038… |

Hors année d’édition, l’écran Sélections affiche **Prochaine édition** et
aucun match n’est créé. Le joueur n’a rien à lancer : les résultats se mettent
à jour au fil du calendrier.

Test de fiabilité sur **15 saisons** :

| Contrôle | Résultat |
|---|---|
| Saisons complètes simulées | 15 / 15 |
| Effectifs nationaux | 23 / 23 à chaque saison |
| Joueurs nationaux stockés dans la sauvegarde | 0 |
| Nouveaux noms apparus | oui (nouvelles générations) |
| Taille de sauvegarde | stable, environ 2,0 Mo |
| Erreurs | aucune |

## 6. Retraites et nouveaux jeunes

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

## 7. Performances mesurées

| Cas | Résultat |
|---|---:|
| Saison complète EN2 (46 journées, 68 coupes, 4 continentales) | **2,3 s** desktop |
| Nouvelle saison après montée/descente | **0,80 s** |
| Nouvelle carrière mobile avec 68 coupes | **0,71 s** après le clic |
| Démarrage mobile à chaud | **1,62 s** |
| Sauvegarde DZ1 avec 68 coupes | **2,05 Mo** |
| Nouvelle carrière DZ1 avec CAN/Asie/Copa élargis | **1,78 Mo** |
| Sauvegarde EN2 avec buteurs et cartons | **2,95 Mo** |
| Coupes simulées | 68 / 68 avec vainqueur |
| Compétitions continentales | 4 × 32 clubs |
| CAN / Coupe d'Asie | 24 équipes, 6 groupes |
| Copa América | 16 équipes, 4 groupes |
| Marché mondial | **45 622 joueurs** |
| Premier chargement du marché mondial (téléphone) | **3,8 s** |

## 8. Limites restantes

- Les barrages de groupe désignent un vainqueur et servent de trophée, mais
  la promotion du groupe est déjà assurée par le vainqueur du groupe.
- Les autres matchs des barrages de promotion sont simulés automatiquement ;
  seuls les matchs du club du joueur sont joués.
- Les coefficients continentaux utilisent désormais une fenêtre de cinq
  saisons, mais restent simplifiés dans le barème des points (participation,
  tours atteints, vainqueur).
- Les feuilles de match des autres pays gardent les buteurs et les cartons,
  mais pas les notes, la possession ou les tirs.
- Le résultat des sélections est calibré par leur force nationale ; les 23
  joueurs servent aux compositions, buteurs et cartons, pas à recalculer la
  force globale de la sélection.
- Les nouvelles générations de sélections sont déterministes et recréées à
  la demande ; elles ne sont pas stockées dans la sauvegarde.

## 9. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | pyramide, montée/descente, phases, coupes, continents, retraites |
| `js/data.js` | composition dynamique des divisions (`setActiveClubs`) |
| `js/cups.js` | 66 coupes nationales + coupes de la Ligue |
| `js/ui.js` | onglets Apertura/Clausura, groupes continentaux, fin de saison |
| `docs/footlord-competitions.md` | ce document |
