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

### Vingt-deux infrastructures

EFM reprend désormais le catalogue complet de FootLord : 22 installations,
20 niveaux, 5 catégories, avec les coûts et les effets exacts.

```text
Académie      8 installations
Entraînement  6 installations
Club          3 installations
Boutique      1 installation
Stade         4 installations
```

Formules :

```text
coût = base × niveau × 1,2^(niveau − 1)
intégrité = 1 − jours / 1 825
réparation = coût × (1 − intégrité) / 2
```

Le détail complet, les tableaux d’effets et les formules de progression sont
dans `docs/footlord-academy-scouting-reverse.md`.

L’ancien modèle à six installations reste migré automatiquement : stade vers
tribunes/services/pelouse, entraînement vers le terrain professionnel,
formation vers le terrain de l’académie, médical vers le centre médical,
boutique vers la boutique et média vers l’éclairage.

### Académie et scouting

À la création d’une carrière, le club du joueur reçoit **15 jeunes** de 14 à
18 ans, hors des 25 places de l’effectif professionnel.

Ensuite, chaque **scout** produit **3 candidats** par rapport de scouting :

- âge de 14 à 18 ans ;
- valeur ancrée sur la qualité du scout ;
- pays et rôles choisis par le joueur ;
- candidats gratuits, à signer ou à ignorer.

L’académie est limitée à **25 joueurs**. Un jeune de plus de **21 ans** doit
être promu ou libéré.

Le joueur peut :

- **promouvoir** un jeune (si l’effectif a de la place) ;
- **libérer** un jeune ;
- voir sa note, son potentiel, son âge et sa valeur ;
- suivre sa progression mensuelle avec les installations de l’académie.

Les noms et nationalités des jeunes restent cohérents avec le pays du club ou
le pays assigné au scout.

### Développement mensuel

La progression tourne tous les **30 jours**, avec un plafond de 50 jours par
mise à jour. Elle utilise :

- l’âge et la courbe `−(âge − 15)^0,85` ;
- les notes explicites DEF, PAS, SHO, PAC, PHY, MEN, GKP ;
- la valeur du joueur et le bonus de +15 pour l’académie ;
- le moral, les blessures et la forme ;
- les compétences moyennes des coachs ;
- les bonus des 22 installations ;
- les multiplicateurs de rôle ;
- la note officielle de chaque match pour les titulaires.

Les clubs IA utilisent le niveau estimé à partir de leur valeur d’équipe,
comme FootLord. Le détail des formules est dans
`docs/footlord-academy-scouting-reverse.md`.

## 3. Performances mobiles

Test sur le TECNO KE5 et en Node :

| Mesure | Résultat |
|---|---:|
| Chargement d’une sauvegarde de 1,49 Mo | **59 ms** |
| 5 saisons complètes avec progression mensuelle | **~35 s** |
| Académie initiale | **15 jeunes** |
| Limite d’académie | **25 joueurs** |
| Candidats par scout | **3** |
| Structures | **22 installations × 20 niveaux** |

Le tick mensuel traite tous les joueurs une fois par mois de jeu. Sur mobile,
le coût reste lissé et les sauvegardes ne stockent que les notes explicites
nécessaires.

## 4. Tests fonctionnels

| Cas | Résultat |
|---|---|
| Ancienne sauvegarde sans structures | Migration vers 22 installations selon la réputation du club |
| Amélioration d’une installation | Niveau +1, budget débité, effets recalculés |
| Intégrité à 0 % | Niveau −1, réparation possible |
| Académie initiale | 15 jeunes de 14 à 18 ans |
| Scouting | 3 candidats par scout, pays et rôles configurables |
| Signature d’un candidat | Académie 15 → 16, joueur ajouté à la sauvegarde |
| Jeune de plus de 21 ans | Promu ou libéré automatiquement |
| Progression mensuelle | Attributs et note globale recalculés |
| 15 saisons complètes | Aucune erreur, compétitions terminées |
| Sauvegarde après test | Récupérée et rechargée : Saliou sow, Arsenal, 49 M€ |

## 5. Ce qui n’a pas été copié

- L’interface en 22 écrans séparés : remplacée par cinq catégories dans
  **Mon club → Infrastructures**.
- Les 30 candidats de staff par métier : réduits à 8 par métier pour la
  lisibilité mobile.
- La dégradation d’intégrité est conservée, mais la réparation reste
  volontaire et signalée dans l’interface.
- Les 4 niveaux de stade et 10 niveaux de capacité : remplacés par les
  installations de stade (pelouse, éclairage, tribunes, services).
- Les compétitions de jeunes et les prêts de jeunes : FootLord n’en a pas,
  EFM ne les invente donc pas. Les jeunes sont exclus du marché et résolus
  via le panneau **Fin de formation**.

## 6. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | académie, développement, infrastructures, stade, médical |
| `js/ui.js` | écran Mon club, académie, entraînement, capacités |
| `js/data.js` | noms des jeunes, joueurs générés |
| `js/data-footlord-all.js` | réservoirs de noms réels par nationalité |
| `docs/footlord-academy-infrastructure.md` | ce document |
