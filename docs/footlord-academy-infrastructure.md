# Academies, développement et infrastructures

## 1. Ce que fait FootLord

### Les structures

FootLord a **22 types d’installations** réparties en 5 catégories :

```text
Academy     8 types (terrain, résidence, physique, tir, passe, gardiens,
            défense, bien-être mental)
Training    6 types (terrain, physique, tir, passe, gardiens, défense)
Club        3 types (médical, résidence, bien-être mental)
Store       1 type  (boutique)
Stadium     4 types (pelouse, éclairage, tribunes, services)
```

Chaque installation monte jusqu’au **niveau 20**. Ses effets sont des
pourcentages cumulés :

- développement des jeunes ;
- développement physique/attaque/passe/défense/gardiens/mental ;
- résistance et récupération des blessures ;
- moral, vitesse d’intégration, entretien de la forme ;
- revenus de billetterie, sponsors, merchandising, droits TV ;
- avantage à domicile.

Le coût suit :

```text
coût = base × niveau × exposition^(niveau - 1)
```

L’intégrité se dégrade sur **1 825 jours** (5 ans). Une installation à 0 %
d’intégrité perd un niveau. Il faut réparer, avec un coût proportionnel à la
dégradation.

Les clubs IA n’ont pas de structures individuelles : leur niveau est estimé à
partir de la valeur de l’équipe.

### Le stade

FootLord sépare :

- **niveau du stade** : 4 niveaux, capacités de base
  1 000 / 5 000 / 25 000 / 125 000 ;
- **niveau de capacité** : 10 niveaux par stade.

Le prix des places dépend du type de match (championnat, coupe
internationale, coupe nationale, amical), avec une affluence estimée selon le
prix et les bonus de tribunes/services.

### Les académies

L’académie FootLord fonctionne avec des **scouts** :

- chaque scout produit **3 candidats** ;
- l’âge des candidats est de **14 à 18 ans** ;
- leur valeur est ancrée sur la qualité du scout ;
- le joueur choisit les candidats à garder ;
- la limite est de **25 joueurs** dans l’académie ;
- les jeunes ont le drapeau `academy`, un bonus de valeur de +15 et
  s’entraînent avec les bonus « jeunes » des installations.

### Le développement des joueurs

Le développement tourne tous les **30 jours** :

- âge, valeur, rôle et potentiel ;
- minutes jouées et notes ;
- moral, forme, blessures ;
- qualité des coachs ;
- bonus des structures ;
- courbe d’âge : progression forte avant 24 ans, déclin après le pic.

Les attributs progressent individuellement (PAC, SHO, PAS, DEF, PHY, MEN,
GKP), avec un plafond de 50 jours cumulés par mise à jour.

## 2. Ce qui a été repris dans EFM

EFM reste volontairement plus simple, pour être lisible sur mobile et ne pas
punir le joueur avec 22 écrans.

### Six infrastructures

| Installation | Niveaux | Effet |
|---|---:|---|
| Stade | 1 → 6 | +6 % de capacité par niveau |
| Centre d’entraînement | 1 → 6 | +10 % de progression par niveau |
| Centre de formation | 1 → 6 | +8 % de qualité des jeunes par niveau |
| Centre médical | 1 → 4 | −5 % de risque de blessure par niveau |
| Boutique du club | 1 → 6 | +12 % de merchandising par niveau |
| Pôle média | 1 → 6 | +10 % de droits TV par niveau |

Les coûts suivent une progression exponentielle proche de FootLord :

```text
coût = base × niveau × 1,15^(niveau − 1)
```

avec :

```text
Stade              2,5 M€
Entraînement       1,5 M€
Formation          1,2 M€
Médical            1,0 M€
Boutique           0,9 M€
Média              1,2 M€
```

Le stade augmente la capacité utilisée pour l’affluence et la billetterie.
Le centre médical réduit les blessures. L’entraînement et la formation
agissent sur la progression. La boutique et le pôle média augmentent les
revenus mensuels de merchandising et de droits TV.

### Académie

À chaque nouvelle saison, le club du joueur reçoit :

- **3 à 6 jeunes** selon le niveau du centre de formation ;
- âgés de 15 à 18 ans ;
- avec une note et un potentiel qui augmentent avec le niveau du centre ;
- hors des **25 places** de l’effectif première équipe.

Le joueur peut :

- **promouvoir** un jeune (si l’effectif a de la place) ;
- **libérer** un jeune ;
- voir son potentiel et son âge ;
- suivre leur progression automatique à chaque séance d’entraînement.

Le centre est limité à **8 jeunes** pour éviter de gonfler la sauvegarde. Les
jeunes s’entraînent automatiquement : un attribut progresse à chaque séance,
avec une chance de gagner une note globale selon le niveau du centre.

Les noms et nationalités des jeunes sont maintenant cohérents avec le pays du
club : les réservoirs de noms viennent des 45 622 joueurs réels.

### Développement annuel

La progression de fin de saison utilise :

- l’âge et le pic de carrière ;
- le potentiel restant ;
- les minutes jouées ;
- le professionnalisme ;
- le niveau du centre d’entraînement ;
- le niveau du centre de formation pour les moins de 21 ans ;
- un bonus supplémentaire pour les joueurs de l’académie.

Les installations du joueur ne boostent plus les clubs IA : seuls les joueurs
de son club en profitent.

## 3. Performances mobiles

Test sur le TECNO KE5, nouvelle carrière à Olympique Akbou (DZ1) :

| Mesure | Résultat |
|---|---:|
| Nouvelle saison complète | **321 ms** |
| Jeunes générés | **3** |
| Effectif première équipe | 20 → 21 après promotion |
| Séance d’entraînement | **5 ms** |
| Sauvegarde avec académie | **2,02 Mo** |
| Noms des jeunes | algériens (Ramy Bensebaini, Youcef Bensebaini…) |
| Nationalité | Algérie |

Le traitement reste léger : une seule passe sur les joueurs de la ligue
active, et 8 jeunes maximum par club utilisateur.

## 4. Tests fonctionnels

| Cas | Résultat |
|---|---|
| Ancienne sauvegarde sans centre médical | Migration automatique, médical niveau 1 |
| Niveau de stade 6 | Capacité +30 %, affluence et billetterie recalculées |
| Centre de formation 2 | +8 %, 3 jeunes, potentiel amélioré |
| Promotion d’un jeune | Effectif 20 → 21, académie 3 → 2 |
| Libération d’un jeune | Retiré de la sauvegarde |
| Entraînement | 4 joueurs progressent, 1 jeune progresse |
| Jeune hors effectif | Ne compte pas dans les 25, pas dans la compo |
| Sauvegarde après test | Récupérée et rechargée : Saliou sow, Arsenal, 49 M€ |

## 5. Ce qui n’a pas été copié

- Les 22 types et 20 niveaux : trop lourds pour l’interface mobile.
- La dégradation d’intégrité sur 5 ans : intéressante mais punitive.
- Les scouts et coachs comme personnels séparés : l’académie est pilotée par
  le centre de formation.
- Les 4 niveaux de stade et 10 niveaux de capacité : remplacés par un niveau
  de stade unique, plus lisible.
- Les compétitions de jeunes et les prêts de jeunes.

## 6. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | académie, développement, infrastructures, stade, médical |
| `js/ui.js` | écran Mon club, académie, entraînement, capacités |
| `js/data.js` | noms des jeunes, joueurs générés |
| `js/data-footlord-all.js` | réservoirs de noms réels par nationalité |
| `docs/footlord-academy-infrastructure.md` | ce document |
