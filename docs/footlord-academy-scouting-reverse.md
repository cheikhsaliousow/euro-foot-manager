# FootLord — académie, scouting et progression

Reverse engineering réalisé sur l’APK Android installé
(`com.footlord_industries.footlord`, Godot 4.5, bytecode 101).
Les scripts compilés `.gdc` ont été extraits du pack d’assets puis
décompilés avec GDRE Tools 2.7.4.

Fichiers sources exploités :

```text
classes/helpers/player_skill_growth.gd     progression et notes de match
classes/helpers/structures_helper.gd       22 infrastructures
classes/helpers/staff_helper.gd            coachs, coachs académie, scouts
classes/team.gd                            académie initiale de 15 jeunes
screens/academy_scouts_screen.gd           écran de scouting (limite 25)
screens/structures_screen.gd               écran des installations
utils/data_loader/player_generator.gd      salaires et contrats
classes/helpers/career_transition_helper.gd candidats et signatures
```

## 1. Infrastructures

### Catalogue exact

22 installations, 20 niveaux, 5 catégories.

| Catégorie | Installation | Coût de base | Effets par niveau |
|---|---|---:|---|
| Académie | Terrain d’entraînement | 75 000 € | progression jeunes +2 % (expo 1,04) |
| Académie | Résidence des jeunes | 75 000 € | moral jeunes +1 % (expo 1,02) |
| Académie | Centre de performance | 50 000 € | physique jeunes +2 |
| Académie | Stand de tir | 50 000 € | attaque jeunes +2 |
| Académie | Terrain de passes | 50 000 € | passe jeunes +2 |
| Académie | Zone défensive | 50 000 € | défense jeunes +2 |
| Académie | Zone gardiens | 50 000 € | gardiens jeunes +2 |
| Académie | Salon bien-être | 50 000 € | mental jeunes +2, moral +0,5 |
| Entraînement | Terrain | 100 000 € | progression pros +2 % (expo 1,04) |
| Entraînement | Centre de performance | 100 000 € | physique +2, résistance −0,1, forme +0,2 |
| Entraînement | Stand de tir | 75 000 € | attaque +2 |
| Entraînement | Terrain de passes | 75 000 € | passe +2 |
| Entraînement | Zone défensive | 75 000 € | défense +2 |
| Entraînement | Zone gardiens | 75 000 € | gardiens +2 |
| Club | Centre médical | 100 000 € | récupération +0,2, résistance −0,1 |
| Club | Résidence | 100 000 € | moral +0,8, intégration +1,2 |
| Club | Salon bien-être | 100 000 € | mental +2, moral +0,2, intégration +0,5 |
| Boutique | Boutique | 100 000 € | merchandising +2 % (expo 1,05) |
| Stade | Pelouse | 100 000 € | blessures −0,2, avantage domicile +0,208 |
| Stade | Éclairage | 50 000 € | droits TV +1 % |
| Stade | Tribunes | 100 000 € | affluence +2 % |
| Stade | Services | 100 000 € | buvette +2 %, affluence +1 % |

Les effets « +2 » sur le physique, l’attaque, la passe, la défense, les
gardiens et le mental ne sont pas des pourcentages : ce sont des **cibles de
travail** qui démarrent à 60 et montent jusqu’à 98 au niveau 20.

### Formules

```text
coût(niveau)   = base × niveau × 1,2^(niveau − 1)
effet(niveau)  = départ + par_niveau × (niveau − 1) × expo^(niveau − 1)
```

- `départ = 60` pour les six attributs d’entraînement, `0` sinon.
- L’intégrité vaut `1 − jours_depuis_dernière_amélioration / 1825`.
- À 0 % d’intégrité, l’installation perd un niveau.
- Réparation : `coût_amélioration × (1 − intégrité) / 2`.

### Clubs IA

Les clubs IA n’ont pas de structures stockées. Leur niveau est estimé à partir
de la valeur de l’équipe :

```text
niveau = clamp(floor((valeur − 60) / 38 × 20), 1, 20)
```

## 2. Staff

### Trois métiers

```text
COACH          entraîneur première équipe, salaire = base × 0,50
ACADEMY_COACH  entraîneur académie,       salaire = base × 0,25
SCOUT          scout,                     salaire = base × 0,25
```

Chaque membre possède **7 compétences** : DEF, PAS, SHO, PAC, PHY, MEN, GKP.
Sa valeur est la moyenne de ces sept notes. Les compétences sont générées
autour de la valeur du club avec ±10.

### Effet des coachs

Pour chaque attribut :

```text
mod_coach(attr) = moyenne_des_compétences_des_coachs(attr) / valeur_du_joueur
```

Sans coach, FootLord applique un malus :

```text
mod_phantom = (valeur_joueur − 10) / valeur_joueur
```

Plusieurs coachs sont **moyennés**, pas additionnés : un mauvais recrutement
peut faire baisser le niveau du staff.

### Marché

- 30 candidats par métier dans FootLord ; EFM en génère 8 par métier.
- Les candidats dont la valeur dépasse `valeur_équipe + 10` ne postulent pas.
- Contrat de 5 ans, renouvellement possible.
- Un licenciement coûte un mois de salaire dans EFM.

## 3. Académie et scouting

### Académie initiale

À la création d’une carrière, le club reçoit **15 jeunes** :

- âge : 14 à 18 ans ;
- postes : cycle GK, DC, DC, DD, DG, MDF, MC, MC, MOC, AD, AG, BU… ;
- valeur d’ancrage : `valeur_équipe − |âge − 28| − 0 à 4` ;
- valeur des jeunes comprimée au-dessus de 70 :

```text
si v ≥ 75 : 72,5 + (v − 75) / 4
si v ≥ 70 : 70 + (v − 70) / 2
sinon      : v
```

### Candidats de scouting

Chaque scout produit **3 candidats** :

```text
k       = clamp((valeur_scout − 50) / 2, 0, 25)
ancre   = valeur_scout − rand(k − 2, k + 2)
âge     = 14 à 18 ans
```

- Le scout peut être affecté à un pays et à une liste de rôles.
- Sans affectation, il couvre tous les rôles et un pays aléatoire.
- Les candidats sont gratuits.
- L’académie est limitée à **25 joueurs**.
- Un jeune de plus de **21 ans** doit quitter l’académie (promotion ou départ).
- Les jeunes portent le drapeau `academy` et s’entraînent avec les bonus
  « jeunes » des installations.

## 4. Progression mensuelle

La progression tourne tous les **30 jours**, avec un plafond de **50 jours**
par mise à jour.

```text
normalizer = jours / 375

p_value    = valeur_du_joueur + 15 si académie
base_value = clamp((p_value − 50) / 50, 0, 1)
value_mod  = 1,2 − base_value × 0,4

training_general = 1 + bonus_progression / 100
injured_mod      = 0,5 si blessé
morale_mod       = 1 + 0,12 × (moral − 62) / 100

mod = 7,5 × training_general × injured_mod × value_mod × morale_mod

valeur_attribut = (mod × coach_mod × structure_mod − 1) × 0,25 + 1

age_mod     = −(âge − 15)^0,85
additif     = age_mod × 0,33

delta(attr) = (valeur_attribut + additif) × normalizer × rôle_mod(attr)
```

`structure_mod` est calculé ainsi :

```text
cible       = 60 + 2 × (niveau − 1) × expo^(niveau − 1)
différence  = cible − p_value
mod         = différence × 2 si différence > 0, sinon différence
structure_mod = mod / 100 + 1
```

Multiplicateurs de rôle (extraits tels quels) :

| Rôle | DEF | PAS | SHO | PAC | PHY | MEN | GKP |
|---|---:|---:|---:|---:|---:|---:|---:|
| GK | 0,3 | 0,5 | 0,1 | 0,7 | 0,8 | 1,0 | 1,0 |
| CD | 1,0 | 0,9 | 0,7 | 0,9 | 1,0 | 1,0 | 0 |
| LB/RB | 0,9 | 0,9 | 0,8 | 1,0 | 0,9 | 1,0 | 0 |
| CDM | 0,85 | 1,0 | 0,85 | 0,85 | 0,95 | 1,0 | 0 |
| CM/CAM | 0,8 | 1,0 | 0,9 | 0,9 | 0,9 | 1,0 | 0 |
| LM/RM | 0,8 | 1,0 | 0,9 | 1,0 | 0,8 | 1,0 | 0 |
| LW/RW | 0,8 | 0,9 | 1,0 | 1,0 | 0,8 | 1,0 | 0 |
| ST | 0,7 | 0,9 | 1,0 | 0,9 | 1,0 | 1,0 | 0 |

Un joueur blessé perd en plus `0,2 × jours / 30` par attribut.

## 5. Progression par note de match

Après chaque match, chaque titulaire reçoit une variation calculée sur sa
note officielle :

- note < 4 : bonus de difficulté si l’adversaire est plus fort ;
- note ≤ 6 : `−8` à `0` mis à l’échelle ;
- note > 6 : `0` à `+8` mis à l’échelle ;
- bonus/malus de 0,1 par point d’écart de valeur avec l’adversaire ;
- temps de jeu et remplaçants pris en compte ;
- gardien divisé par 1,5 ;
- variation finale bornée à ±0,1 par match.

## 6. Compétitions de jeunes et prêts de jeunes

Le reverse ne montre **aucune compétition de jeunes** dans FootLord :

- pas de championnat U19/U21 ;
- pas de coupe de jeunes ;
- pas de calendrier séparé pour l’académie.

L’académie est une réserve d’entraînement, pas une équipe engagée.

Les jeunes ne sont **ni transférables ni prêtables** :

- `transfer_helper.gd` exclut tous les joueurs `academy == 1` ;
- `transfers_screen.gd` les masque du marché ;
- les écrans de prêt ne les proposent jamais ;
- un jeune doit d’abord être promu pour apparaître dans le marché.

À la fin de saison, les jeunes de plus de 21 ans passent par un écran dédié
(`academy_retirements_screen.gd`) :

- onglet **Libérer** ;
- onglet **Promouvoir** ;
- le joueur bascule d’un onglet à l’autre ;
- la confirmation applique les choix, puis la nouvelle saison peut avancer.

EFM reprend ce comportement :

- panneau **Fin de formation** dans Mon club → Académie ;
- promotion ou libération obligatoire avant de lancer la nouvelle saison ;
- les jeunes sont exclus du marché des transferts et des prêts.

## 7. Ce qui a été repris dans EFM

- 22 installations, 20 niveaux, coûts et effets FootLord.
- Intégrité sur 1 825 jours, réparation au prorata.
- Coachs, coachs académie et scouts avec 7 compétences.
- Académie de 15 jeunes à la création, limite 25, sortie à 21 ans.
- 3 candidats par scout, ancrés sur la valeur du scout.
- Progression tous les 30 jours, plafond 50 jours.
- Progression par note de match pour les titulaires.
- Les clubs IA utilisent le niveau estimé à partir de leur valeur.
- Exclusion des jeunes du marché des transferts et des prêts.
- Panneau **Fin de formation** pour les plus de 21 ans, avec blocage de la
  nouvelle saison tant que la situation n’est pas résolue.
- Quand l’effectif professionnel passe sous 20 joueurs, l’académie est
  sollicitée en premier : gardien prioritaire, puis les plus âgés, comme
  `Team.ensure_squad_valid` dans FootLord.

Adaptations mobiles :

- 8 candidats de staff par métier au lieu de 30 ;
- marché du staff renouvelé chaque saison ;
- les contrats du staff sont prolongés automatiquement de 3 ans (+5 %) si le
  club peut couvrir six mois de salaire ; sinon le membre part ;
- les effets `intégration` et `forme` sont appliqués progressivement ;
- les écrans sont regroupés dans **Mon club → Infrastructures / Académie /
  Staff** pour éviter 22 écrans séparés.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `js/fl-academy.js` | structures, staff, formules de progression et de scouting |
| `js/engine.js` | état, académie, staff, tick mensuel, match |
| `js/data.js` | notes explicites des joueurs, rôle et valeur |
| `js/ui.js` | onglets Mon club, académie, staff, infrastructures |
| `docs/footlord-academy-scouting-reverse.md` | ce document |
