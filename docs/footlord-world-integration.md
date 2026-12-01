# Tous les championnats et clubs FootLord dans EFM

## 1. Ce que contient vraiment FootLord

Le pack 2026/27 contient :

| Élément | Nombre |
|---|---:|
| Joueurs | **45 622** |
| Clubs | **1 475** |
| Ligues | **84** |
| Nations | **66** |
| Stades | **1 336** |
| Managers | **1 402** |

Les ligues vont de la D1 à la D3 selon les pays. Cinq compétitions sont
organisées en groupes :

```text
ARG2   Primera Nacional       2 groupes de 18
IN2    Indonesia Championship 2 groupes de 10
IT3    Serie C                3 groupes de 20
E3G    Primera Federación     2 groupes de 20
MLS1   Major League Soccer    2 conférences de 15
```

Quatre clubs n'ont aucun joueur dans le pack et 15 clubs ont moins de
18 joueurs. EFM les complète avec des jeunes générés, comme avant.

## 2. Comment FootLord charge tout ça

FootLord ne charge pas seulement le championnat du joueur.

1. Il lit **toutes** les nations, ligues et équipes dans des dictionnaires
   (`GameManager.nations`, `leagues`, `teams`).
2. Il insère **tous les joueurs** dans la base de carrière par lots de 1 000.
3. Il utilise SQLite, des index et des écritures « slim » pour que les clubs IA
   n'écrivent que les colonnes utiles.
4. Les requêtes du marché sont paginées (`LIMIT`, `after_id`).

C'est pour cela que FootLord peut gérer 45 000 joueurs : la base fait le
travail. Mais cela veut aussi dire que leur chargement initial est lourd.

## 3. La solution EFM : métadonnées légères + effectifs à la demande

EFM garde ses 20 ligues historiques et leurs identifiants, pour ne pas casser
les sauvegardes existantes. Il ajoute ensuite les compétitions FootLord qui
manquent.

```text
20 ligues EFM existantes      379 clubs
71 ligues FootLord ajoutées  1 114 clubs
------------------------------------------
91 ligues                    1 493 clubs
66 pays
```

Les 71 nouvelles ligues ne pèsent que **0,22 Mo** : nom, pays, division,
stade, capacité, force et couleurs. Aucun joueur n'est chargé au démarrage.

### Correspondance des clubs

- **360 clubs EFM** sont reliés à leur équipe FootLord et reçoivent leurs vrais
  effectifs.
- **19 clubs** sans données réelles (18 en `pl2` + SCU Torrenze) gardent des
  effectifs générés.
- **Tous les clubs des nouvelles ligues** ont un `flTeamId` et reçoivent leurs
  vrais joueurs quand la ligue devient active.

La table de correspondance évite les doublons : un même club FootLord ne peut
pas être attribué à deux clubs EFM.

### Effectifs à la demande

Le fichier compact `js/data-footlord-all.js` (2,7 Mo) contient les 45 622
joueurs. Quand une carrière démarre :

1. le fichier est chargé en arrière-plan dès l'étape « pays » ;
2. les joueurs sont regroupés par équipe FootLord ;
3. seuls les clubs de la ligue active sont transformés en joueurs EFM ;
4. chaque effectif est plafonné à 25 joueurs, avec au moins 2 gardiens si
   possible.

`footlordSquadFor(clubId)` fait la jointure :

```text
club EFM -> flTeamId -> lignes du club -> joueurs EFM
```

Les 45 000 joueurs ne sont jamais ajoutés à `state.players`. Seuls les clubs
de la ligue active sont instanciés.

### Pourquoi avoir supprimé `data-footlord-players.js`

L'ancien fichier de 9,4 Mo était chargé au démarrage pour 8 965 joueurs. Il est
remplacé par la base compacte, chargée uniquement quand on démarre une carrière
ou qu'on ouvre le scouting.

Gain :

- démarrage plus léger ;
- une seule source de vérité pour les 45 622 joueurs ;
- plus de duplication entre le marché, le scouting et les effectifs.

## 4. Écran de démarrage

- **66 pays** disponibles ;
- recherche de pays ;
- 1 à 3 divisions par pays ;
- les ligues à groupes sont séparées en groupes jouables :
  - `it3a`, `it3b`, `it3c` ;
  - `e3ga`, `e3gb` ;
  - `arg2a`, `arg2b` ;
  - `in2a`, `in2b` ;
  - `mls1a`, `mls1b`.

Cela évite une ligue à 60 clubs et garde des calendriers raisonnables.

## 5. Performances mesurées sur le TECNO KE5

| Mesure | Résultat |
|---|---:|
| Démarrage avec sauvegarde (à chaud) | **1,5 s** |
| Démarrage écran de choix du pays | **1,7 s** |
| Nouvelle carrière en Algérie | **0,87 s** après le clic |
| Mur total choix du club → jeu | **1,4 s** |
| Effectif Olympique Akbou | **23 joueurs réels** |
| Calendrier DZ1 | **240 matchs** |
| Sauvegarde DZ1 | **2,02 Mo** |
| Scouting après chargement | **1,5 s** (construction des index) |
| Mémoire JS | **16 à 18 Mo** |
| Ligues | **91** |
| Pays | **66** |
| Clubs | **1 493** |

Les temps incluent le rendu, pas seulement le calcul.

## 6. Fiabilité testée

| Cas | Résultat |
|---|---|
| Sauvegarde existante | Se charge normalement, aucun effectif écrasé |
| Nouvelle carrière DZ1 | 23 joueurs réels, pas de doublon |
| Arsenal | Effectif réel (Saka, Ødegaard, Gyökeres…) |
| Clubs `pl2` | 19 fallback générés, comme avant |
| Deux clubs pour une même équipe FootLord | Corrigé : un seul mapping |
| Ligue à groupes | Découpée en groupes de 10 à 20 clubs |
| Fichier de données absent | Le démarrage est bloqué avec un message, pas de sauvegarde fictive |
| Sauvegarde après test | Restaurée à l'identique (2 836 992 octets) |

## 7. Limites

- Les Apertura/Clausura ont deux phases séparées et une remise à zéro des
  points au début du Clausura.
- La montée/descente est réelle dans toute la pyramide, y compris les niveaux
  en groupes (un promu par groupe).
- Les barrages de promotion décernent la 3e place de montée ; le club du
  joueur joue ses matchs de barrage.
- Les 66 pays ont une coupe nationale ; la coupe du joueur est jouable, les
  autres jouent réellement leurs tours en arrière-plan avec buteurs et
  cartons.
- CAF, CONMEBOL Libertadores, AFC et CONCACAF sont des compétitions à
  32 clubs avec phase de groupes puis élimination directe, qualifiées par
  pays avec des places recalculées chaque saison.
- Le marché mondial propose les 45 622 joueurs FootLord.
- Les sélections nationales ont des effectifs de 23 joueurs à la demande et
  leurs compétitions se jouent automatiquement à leur date du calendrier.
- Les retraites suivent le modèle FootLord et les clubs renouvellent leurs
  effectifs avec de jeunes joueurs.
- Les 19 clubs fallback gardent des joueurs générés.
- Les anciennes carrières gardent leurs effectifs ; les nouvelles utilisent la
  base réelle.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `js/data-footlord-world.js` | 71 ligues + 1 114 clubs + mapping clubs (0,22 Mo) |
| `js/data-footlord-all.js` | 45 622 joueurs, format compact (2,7 Mo) |
| `js/data.js` | fusion des ligues, `findClub` O(1), effectifs à la demande |
| `js/ui.js` | chargement différé, écran de démarrage, scouting |
| `docs/footlord-market.md` | marché mondial 45 622 joueurs |
| `docs/footlord-national-teams.md` | effectifs de sélections à la demande |
| `js/engine.js` | calendriers, coupes, carrière |
| `tests/footlord-db.html` | prototype IndexedDB (optionnel) |
| `docs/footlord-45k-architecture.md` | architecture de la base joueurs |
| `docs/footlord-academy-infrastructure.md` | académie, développement et infrastructures |
| `docs/footlord-competitions.md` | Apertura/Clausura, groupes, coupes et continents |
