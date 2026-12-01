# FootLord 2.5.18 — Reverse engineering technique

> Analyse statique et dynamique réalisée avant de reprendre la saison.
> Objectif : comprendre les mécaniques, le modèle de données et l'UX de FootLord,
> puis en tirer des améliorations concrètes pour Euro Foot Manager.
>
> Aucun asset propriétaire ni code source n'est recopié dans Euro Foot Manager.
> Les formules ci-dessous sont des faits techniques, reformulés pour l'analyse.

---

## 1. Méthode et résultat

| Élément | Résultat |
|---|---|
| Package | `com.footlord_industries.footlord` |
| Version | `2.5.18` (`versionCode 378`) |
| Moteur | Godot `4.6` |
| ABI | `armeabi-v7a` |
| Scripts | 543 fichiers `.gdc`, **543/543 décompilés** |
| Format | `GDSC`, bytecode **101**, payload **zstd** |
| Chiffrement | aucun sur les scripts |
| Outil | GDRE Tools `2.7.4`, définition bytecode `4.5.0` (même jeu de tokens que 4.6) |
| Base | SQLite, schéma `14` |
| Données | datapacks JSON, dont un pack « real world » téléchargé |

Le pack réel téléchargé depuis l'endpoint public contient :

- **1 475 clubs**
- **84 ligues**
- **45 622 joueurs**
- **1 336 stades**
- 14 datapacks disponibles (2026/27, rétro 2006, FIFA 15, etc.)

Le pack local embarqué dans l'APK est un fallback : 84 ligues et 1 475 clubs,
mais **0 joueur, 0 manager, 0 stade**. Les joueurs sont générés procéduralement
si aucun pack réel n'est présent.

Validation : Benjamin Šeško dans le pack réel = `84.95 OVR`, valeur `78 M€`,
salaire demandé observé en jeu `8.03 M€/an`. La formule de salaire donne
`6.72 M€ × 1.2 = 8.06 M€`. La formule de valeur donne `78.8 M€`. Les deux
formules sont donc confirmées.

---

## 2. Architecture et modèle de données

### 2.1 Tables principales

| Table | Rôle |
|---|---|
| `save_metadata` | plusieurs sauvegardes, DB fixe + DB temporaire |
| `general` | date, ids, réglages, carrière, finances agrégées |
| `teams2` | club, effectif, lineup, budget, sponsors, structures, tactiques |
| `players2` | attributs, rôles, contrat, forme, moral, fatigue, blessures, stats |
| `players_retired2` | historique des retraités |
| `managers2` | manager, contrat, confiance, résultats |
| `matches2` | match, compétition, événements, notes, statistiques |
| `leagues2`, `champs2`, `cups2`, `int_cups2` | compétitions |
| `nations2` | nations, continents, places internationales |
| `messages2` | boîte de réception, offres, blessures, sponsors |
| `injuries2` | historique blessures |
| `historic_*` | résultats, classements, awards, transferts |
| `coefficients2` | coefficients UEFA-like |
| `woof_posts` | réseau social interne |
| `pc_*` | mode carrière joueur |

### 2.2 Joueur

Attributs : `PAC, SHO, PAS, DEF, PHY, MEN, GKP`.

Rôles : `GK, CD, LB, RB, CDM, CM, CAM, LM, RM, LW, RW, ST`.

Chaque joueur a :

- un rôle principal ;
- un `roles_level` de 0 à 10 pour chaque rôle (familiarité) ;
- une valeur marchande calculée ;
- un salaire annuel ;
- une date de fin de contrat ;
- une forme (`form`, `form_momentum`, `form_recent`) ;
- un moral (`morale`, `morale_meta`) ;
- une fatigue ;
- une blessure éventuelle ;
- des stats carrière et par saison.

### 2.3 Note par rôle

La note d'un joueur à un rôle est une moyenne pondérée d'attributs :

| Rôle | DEF | PAS | SHO | PAC | PHY | MEN | Somme |
|---|---:|---:|---:|---:|---:|---:|---:|
| CD | 10 | 2 | 1 | 2 | 7 | 5 | 27 |
| LB/RB | 8 | 3 | 1 | 8 | 7 | 5 | 32 |
| CDM | 6 | 10 | 4 | 1 | 4 | 5 | 30 |
| CM | 5 | 10 | 5 | 3 | 6 | 5 | 34 |
| CAM | 3 | 9 | 7 | 4 | 3 | 5 | 31 |
| LM/RM | 2 | 7 | 5 | 10 | 2 | 5 | 31 |
| LW/RW | 1 | 7 | 7 | 10 | 2 | 5 | 32 |
| ST | 1 | 5 | 10 | 6 | 6 | 5 | 33 |
| GK | — | — | — | — | — | — | `GKP` |

Puis on applique la familiarité du rôle :

| `roles_level` | Multiplicateur |
|---:|---:|
| 10 | 100 % |
| 9 | 95 % |
| 8 | 90 % |
| 7 | 80 % |
| 6 | 70 % |
| 5 | 55 % |
| 4 | 40 % |
| 3 | 32,5 % |
| 2 | 25 % |
| 1 | 17,5 % |
| 0 | 10 % |

C'est ce mécanisme qui explique les notes catastrophiques quand un joueur est
aligné hors poste : un CM à 85 peut tomber à 25–50 en CAM si sa familiarité est
faible.

### Implémentation EFM

Chaque joueur possède maintenant un `rolesLevel` de 0 à 10 pour les 12 rôles
FootLord. Le rôle principal vaut 10, les postes secondaires 8, les rôles
voisins sont déduits du poste. La note de rôle applique les poids ci-dessus
puis le multiplicateur de familiarité.

L’auto-composition :
- calcule d’abord `note_rôle × familiarité` pour chaque joueur et chaque slot ;
- place le gardien puis remplit les slots par meilleur score ;
- améliore la composition par remplacements et échanges ;
- ne place jamais un joueur uniquement parce qu’il a 10 de familiarité si sa
  note de rôle est faible.

La fiche joueur affiche les compétences FootLord et les niveaux de rôle.
La force d’une équipe utilise désormais ces notes de rôle, pas seulement la
note globale.

---

## 3. Valeur marchande et salaire

### 3.1 Valeur marchande

Pour une note de rôle `v` :

```
mk = (v / 30)^16 × 6
```

Puis :

```
si âge < 39,583 :
    mk *= 2 − âge² × 0,0038 + âge³ × 0,000064
si âge < 20 :
    mk *= (21 − âge)^(1/4)
si mk > 80 M :
    mk −= (mk − 80 M) × 0,5
si mk < 10 000 :
    mk += ((10 000 − mk) / 3)^0,6 × 3
arrondi à 2 chiffres significatifs
```

Exemples (rôle ST, sans ajustement) :

| OVR | 18 ans | 22 ans | 26 ans | 30 ans | 34 ans |
|---:|---:|---:|---:|---:|---:|
| 70 | 6,96 M | 3,90 M | 2,58 M | 1,43 M | 0,57 M |
| 75 | 21,0 M | 11,8 M | 7,77 M | 4,30 M | 1,71 M |
| 80 | 59,0 M | 33,0 M | 21,8 M | 12,1 M | 4,81 M |
| 85 | 117,8 M | 83,6 M | 57,6 M | 31,9 M | 12,7 M |
| 90 | 234,1 M | 148,8 M | 111,8 M | 79,6 M | 31,7 M |

La courbe est **très convexe** : +5 points de note peuvent multiplier la valeur
par 2 à 3. C'est le cœur de l'économie du jeu.

### 3.2 Salaire annuel

```
s = v
répéter 11 fois : s = s × v / 25
s /= 15
mod_âge = (âge − 15)^(1/4)          si âge ≥ 16
        = 1 / sqrt(17 − âge)        sinon
salaire = s × mod_âge
si salaire < 100 000 : salaire += (100 000 − salaire) / 5
```

Exemples :

| OVR | 22 ans | 26 ans | 30 ans | 34 ans |
|---:|---:|---:|---:|---:|
| 70 | 0,63 M | 0,70 M | 0,76 M | 0,81 M |
| 75 | 1,44 M | 1,61 M | 1,74 M | 1,85 M |
| 80 | 3,13 M | 3,50 M | 3,78 M | 4,01 M |
| 85 | 6,47 M | 7,24 M | 7,83 M | 8,30 M |
| 90 | 12,85 M | 14,38 M | 15,54 M | 16,49 M |

À l'achat, le salaire demandé est `1,2 ×` ce montant. À la prolongation, un
joueur mécontent peut demander jusqu'à `+25 %`.

### 3.3 Prix demandé par le club

```
prix = mk_value × importance_ask
```

`importance_ask` dépend :

- de l'écart entre le joueur et le niveau du club ;
- de l'âge (facteur `1,2 ×` autour de 28 ans) ;
- du statut « sur la liste » (`× 0,8`) ;
- d'un match contre un rival (`× 1,33`).

Le facteur club peut aller de `1` à `2` environ : un club faible qui possède
une star demande beaucoup plus que sa valeur de marché.

---

## 4. Moteur de match

### 4.1 Force d'équipe

On moyenne les 11 titulaires, avec :

```
valeur_match = valeur_rôle
             − 10 + fatigue/10
             + (settling_factor − 1) × valeur
             + points de forme
             + points de moral
```

Puis on applique **quatre fois** :

```
f(x) = x^1,75 / 20
```

et :

```
force = f(f(f(f(valeur_match))))
```

Avantage domicile : `× 1,05` en moyenne (10 % de base moyenné avec les
infrastructures). Infériorité numérique : `× 0,6` par joueur manquant.

Cette transformation est extrêmement convexe. Quelques valeurs :

| Note moyenne | Force transformée |
|---:|---:|
| 70 | 589 |
| 75 | 1 125 |
| 80 | 2 060 |
| 82 | 2 597 |
| 85 | 3 638 |
| 88 | 5 037 |
| 90 | 6 219 |

### 4.2 Buts

```
λ = 5,5 × (force_équipe / (force_équipe + force_adverse))^1,3
```

Puis, chaque minute :

```
probabilité de but = (λ / 90) × 0,667^(buts déjà marqués)
```

Le facteur `0,667` est un **taper** : plus une équipe marque, plus elle marque
difficilement. C'est ce qui évite les scores de 9-0.

Exemples simulés (domicile neutre) :

| Adversaires | λ avant taper | Buts attendus après taper | V / N / D |
|---|---:|---:|---:|
| 80 vs 80 | 2,23 / 2,23 | 1,65 / 1,65 | 35 / 29 / 35 |
| 85 vs 80 | 3,07 / 1,47 | 2,08 / 1,18 | 62 / 24 / 14 |
| 88 vs 85 | 2,71 / 1,78 | 1,90 / 1,38 | 51 / 27 / 22 |
| 90 vs 80 | 3,79 / 0,90 | 2,40 / 0,79 | 81 / 14 / 5 |

Conclusion : **+5 points de moyenne = +18 points de victoire**, +10 points =
+45 points. C'est brutal mais lisible.

### 4.3 Événements

- 1 à 5 vérifications d'événement par minute.
- Tirs : `18 × sqrt(ratio de force)` tirs totaux, 35 % cadrés.
- Penalty : 1 % par action.
- Coups francs : 4 % des buts.
- Corners : 12 % des buts.
- Cartons : 1–3 jaunes par équipe, rouge ~1,5 %.
- Blessures : 3 %/1,5 %/7,2 % selon la gravité de la faute, réduites par la
  résistance.
- 5 remplacements possibles, planifiés selon le score et la fatigue.

### 4.4 Notes des joueurs

- Départ à `6,0`.
- Dérive positive par minute (`+0,002` à `+0,014`).
- But : `+0,5–0,6` pour toute l'équipe, `+0,3–0,4` pour le buteur et le passeur.
- But encaissé : `−0,5–0,6` pour toute l'équipe.
- Carton jaune : `−0,8–1,0` ; rouge : `−0,6–0,8`.
- Clean sheet : `+0,5` défenseurs/GK, `+0,4` milieux.
- Note finale entre `3,0` et `10,0`.

Ces notes alimentent ensuite la forme et la progression.

### Implémentation EFM du moteur

Le moteur reprend maintenant :

- la valeur de match par titulaire : note de rôle, fatigue, forme et moral ;
- la transformation convexe `x^1,75 / 20` appliquée quatre fois ;
- l’avantage domicile ;
- `λ = 5,5 × (force / (force + force adverse))^1,3` ;
- la probabilité de but par minute avec le taper `0,667^buts_déjà_marqués` ;
- un fil de match avec buts, tirs, arrêts, corners et cartons ;
- des notes de joueur calculées dès le coup d’envoi à `6,0`, puis buts,
  passes, cartons, clean sheet et dérive ;
- l’utilisation de ces notes pour la forme, le moral et les statistiques.

Les trois styles inertes de FootLord ne sont pas reproduits : les styles et la
mentalité gardent un effet lisible.

---

## 5. Tactiques

### 5.1 Styles

8 styles sont proposés :

| Index | Style | Effet réel |
|---:|---|---|
| 0 | Counter | Ratio vitesse attaquants / défenseurs adverses |
| 1 | Possession | **Aucun** (fallback 1,0) |
| 2 | Direct play | **Aucun** |
| 3 | Pressing | Ratio PHY/MEN/PAC + bonus de fatigue |
| 4 | Balanced | 1,0 |
| 5 | Long ball | **Aucun** |
| 6 | Tiki-taka | Ratio PAS/MEN / DEF/PHY/MEN |
| 7 | Park the bus | Ratio DEF/MEN / SHO/MEN/PAS |

**3 styles sur 8 sont inertes.** C'est un défaut de conception à ne pas
reproduire.

### 5.2 Mentalité

Slider `0,2` à `0,8`, idéal `0,5`.

```
multiplicateur de force = (1 − |0,5 − mentalité|)²
```

À `0,8` : `0,49`, soit **−51 % de force**. Comme le multiplicateur s'applique
aux deux équipes, si les deux jouent la même mentalité les buts ne changent
pas ; mais dès qu'une équipe s'écarte, elle se pénalise. **0,5 est strictement
dominant.**

### 5.3 Tir

Le slider `shooting` influence la fréquence des tirs et la probabilité de
cadrer, mais **pas le score** : les buts sont tirés par le modèle `λ` ci-dessus.
Il est donc surtout cosmétique.

### 5.4 Formation

La force ne dépend que de la moyenne des 11 notes de rôle. Il n'y a pas de
bonus tactique de formation. La seule vraie question est : **quels joueurs
mettent la meilleure moyenne dans les 11 rôles du module ?**

D'où le conseil 4-4-2 : quatre rôles de milieu (RM, CM, CM, LM) et deux
attaquants, donc peu de joueurs hors poste dans un effectif classique. Les
modules à un seul CAM (4-3-1-2, 4-2-3-1) exposent le bug d'auto-composition.

---

## 6. Auto-composition : le bug observé

L'algorithme :

1. calcule la note de chaque joueur à chaque rôle ;
2. place d'abord les joueurs dont `roles_level >= 10` dans leur meilleur slot ;
3. remplit les slots restants par le meilleur score ;
4. améliore par échanges (hill climbing).

Le problème : `roles_level` mesure la **familiarité**, pas la qualité. Un joueur
peut avoir `10` en CAM et une note de 25 parce que ses attributs ne conviennent
pas. L'algorithme peut donc :

- placer un spécialiste dans un rôle où il a 10 de familiarité mais une note
  basse ;
- pousser un excellent CM dans un rôle secondaire ;
- produire Simeone CM 50 et Baena CAM 25.

C'est exactement le symptôme constaté. La correction consiste à **ne jamais
séparer familiarité et note** : le score d'un slot doit être
`note_rôle × malus_de_familiarité`, avec un plancher et une pénalité explicite.

---

## 7. Progression, forme, moral, fatigue

### 7.1 Entraînement

Tous les 30 jours (max 50 jours rattrapés) :

```
normalizer = jours / 375
mod = 7,5
pénalité_age = −(âge − 15)^0,85 × 0,33
delta_attr = (mod × multiplicateurs + pénalité_age)
           × normalizer × poids_du_rôle
```

Multiplicateurs : structures, coach, moral, blessure (`× 0,5`), valeur du joueur.

Exemple : à 20 ans, +0,25 par attribut et par mois ; à 28 ans, +0,37 ; à 35 ans,
+0,26. **Tous les joueurs progressent encore à 35 ans.** Il n'y a pas de
potentiel caché ni de déclin hors blessure. C'est une faiblesse : à long terme,
les joueurs montent vers 99,9.

La progression par match peut être négative : `±0,1` par attribut selon la note.

### 7.2 Forme

Basée sur les 5 dernières notes :

```
from_ratings = clamp((moyenne − 6) × 3,5, −4, +4)
form = 50 + clamp(0,8 × from_ratings + 0,2 × aléatoire, −4, +4) × 12,5
```

Une moyenne de 7,5 donne **+3,2 de note de rôle** ; une moyenne de 4,5 donne
`−4`. La forme est donc un facteur majeur, plus fort que le moral.

### 7.3 Moral

7 rôles d'effectif :

| Rôle | Part de minutes attendue |
|---|---:|
| Key player | 80 % |
| Starter | 60 % |
| Rotation | 35 % |
| Prospect | 12 % |
| Backup | 25 % |
| Young | 5 % |
| Surplus | 0 % |

Composantes : minutes, performances, salaire par rapport au salaire demandé,
résultats, structures, capitaine, contrat court, promesse rejetée, surplus.

Effets :

- note de rôle : `−3` (moral 0) à `+1` (moral 100) ;
- entraînement : `±12 %` ;
- prolongation : jusqu'à `+25 %` de salaire ;
- refus de prolongation sous 20 de moral.

### 7.4 Fatigue

- Drain : `0,5–0,95` par minute pour un joueur de champ, `0,2–0,4` pour un GK.
- Récupération : `15 / jour × mod_âge` (1,08 à 20 ans, 0,90 à 30 ans).
- Effet : `−10 + fatigue/10` sur la note de rôle.

À 0 de fatigue : `−10` de note. C'est énorme après la transformation
exponentielle. La rotation n'est pas cosmétique.

### 7.5 Blessures

7 types, de 4 à 90 jours. La résistance réduit la probabilité
(`1 / (1 + pct/100)`) ; la récupération réduit la durée
(`jours / (1 + pct/100)`).

---

## 8. Finances

### 8.1 Initialisation

```
bank_balance = 17,5 % de la valeur marchande de l'effectif
budget       = 8 % de la valeur marchande + bank_balance
daily_salaries = masse salariale annuelle / 365
```

### 8.2 Revenus

**TV** :

```
tv_club = max(masse_salariale × facteur / 10
              − (bank_balance − valeur_effectif / 5) / 8, 0)
facteur = 4 (ou 3 si le club joue une coupe)
```

Le total est ensuite **réparti à parts égales** entre les clubs de la ligue.
Les infrastructures « lighting » augmentent ce montant.

**Sponsors** :

| Slot | % de la masse salariale |
|---|---:|
| Main | 10 % |
| Secondary | 5 % |
| Shirt | 7,5 % |
| Stadium | 9 % |

Trois types de paiement :

- upfront : `75 %`, proratisé sur la durée ;
- annual : `100 %`, +10 % pour 3 ans, +20 % pour 4 ans ;
- monthly : `125 %`, versé en 12 fois.

**Merchandising** :

```
yearly = 50 000 € à 50 de valeur
       → 30 M€ à 90 de valeur (exposant 3)
```

**Matchday** :

```
attendance = (capacité × appeal − (prix − prix_ref) × capacité / 150)
             × (1 + bonus_attendance)
appeal = 0,8 ligue / 0,95 coupe internationale / 0,75 coupe / 0,5 amical
revenu = attendance × prix + attendance × 2,5 − capacité × 25
```

Le `− capacité × 25` est la maintenance. Avec les prix par défaut (`30 €`), un
stade de 85 000 places est presque à l'équilibre. **Optimiser le prix des
billets est un levier important** : monter à 60–100 € peut doubler le revenu
net.

### 8.3 Structures

22 types, 5 catégories (academy, training, club, store, stadium), 20 niveaux.

Coût :

```
coût = base × niveau × 1,2^niveau
```

Bénéfices : entraînement, résistance aux blessures, récupération, moral,
vitesse d'adaptation, avantage domicile, affluence, revenus TV, merchandising,
services.

L'intégrité se dégrade sur 5 ans ; il faut réparer.

### 8.4 Sponsors et monétisation

- 4 slots de sponsor, 3 offres par recherche.
- Les slots « shirt » et « stadium » demandent une pub rewarded.
- VIP = suppression des pubs + points de soutien.
- Dons, pack graphique, création de datapack.
- **Pas de pay-to-win** : pas d'achat de budget, de joueurs ou de victoires.

### Implémentation EFM des finances

- **Droits TV mensuels** : calculés selon la réputation du club, sa position
  au classement et le niveau du pôle média.
- **Merchandising mensuel** : calculé selon la réputation et le niveau de la
  boutique.
- **Billetterie** : affluence selon le prix, recettes guichet, buvette et
  maintenance du stade.
- **Six infrastructures** : stade, entraînement, formation, médical, boutique
  et média.
- Les coûts d’amélioration suivent `base × niveau × 1,15^(niveau−1)`.
- Les revenus mensuels sont versés automatiquement quand le calendrier change
  de mois, même si le joueur avance de plusieurs semaines.
- L’écran Finances affiche les revenus TV et merchandising, la billetterie
  estimée et le détail des dernières opérations.

---

## 9. Transferts et IA

### 9.1 Disponibilité

Un joueur non listé est prenable selon sa note :

| OVR | Probabilité de passer le filtre |
|---:|---:|
| < 80 | 100 % |
| 80–82 | 80 % |
| 82–85 | 73 % |
| 85–87 | 65 % |
| 87–88 | 55 % |
| 88–89 | 45 % |
| 89–90 | 35 % |
| 90–91 | 23 % |
| 91+ | 20 % |

Plus : pas de transfert dans les 120 jours, pas de joueur déjà transféré
récemment, pas de joueur d'un club à moins de 21 joueurs, pas de joueur
« unsellable ».

### 9.2 Prix et exécution CPU

- Prix demandé : `mk_value × importance`.
- Le CPU paie `80–95 %` du prix demandé.
- Le budget du CPU doit couvrir **frais + un an de salaire**.
- Les jeunes et les remplaçants partent souvent en prêt.
- Prêt : 80–100 % du salaire, option ou obligation d'achat dans ~40 % des cas.
- Prime rival : `× 1,33`.

### 9.3 Besoins des clubs

Le CPU analyse :

- les rôles manquants ;
- la profondeur par rôle ;
- l'écart entre le titulaire et le remplaçant ;
- la qualité globale de l'effectif ;
- le budget par slot.

Il recrute en priorité pour combler un besoin, puis pour améliorer la qualité.
C'est ce qui donne l'impression d'un marché vivant.

---

## 10. Compétitions et calendrier

- 84 ligues, 1 475 clubs, 45 622 joueurs.
- Types : round robin 2/3/4, apertura/clausura, groupes.
- Coupes nationales, coupes continentales, Super League, World Cup.
- Coefficients et classements historiques.
- Début de saison : 1er juillet.
- Mercato : jours 0–62 (été) et 184–215 (hiver).
- Fin de saison : retraites à 33–40 ans avec probabilité, contrats IA,
  remplissage des effectifs à 24 joueurs minimum, youth intake.

---

## 11. UX et interface

### Points forts

- Navigation à 5 onglets : Home, Team, Transfers, Manager, Hub.
- Header constant : retour, titre, date, argent, bouton continuer.
- Cartes arrondies, hiérarchie typographique claire, palette sombre.
- Hub central : classements, résultats, stats, recherches.
- Fiche joueur très riche : radar, rôles, forme, moral, contrat, valeur,
  historique.
- Pré-match : rapport adversaire, cotes, composition, simulation/live.
- Match live : terrain 2D/3D, commentaires, stats, notes, remplacements,
  vitesse.
  - Le fil du match garde **le même sens que le score** : équipe à domicile
    à gauche, équipe à l’extérieur à droite.
  - Chaque action est alignée du côté de son équipe ; la minute reste au
    centre, collée à la carte de l’action.
  - Le bandeau du fil reprend les deux mêmes équipes, dans le même ordre.
- Négociation : jauge de tension, contre-offres, promesse de rôle, durée.
- Finance : matrice revenus/dépenses, sponsors, billets, structures.
- Accessibilité : bridge lecteur d'écran, skip des pubs pour lecteurs d'écran.
- Localisation complète.

### Points faibles

- Formules opaques : le joueur ne sait pas pourquoi une composition est mauvaise.
- Auto-composition qui sépare familiarité et qualité.
- 3 styles tactiques inertes.
- Mentalité non équilibrée strictement dominante.
- Pas de potentiel ni de déclin : progression infinie.
- Beaucoup d'écrans imbriqués, parfois redondants.
- Pubs rewarded sur la recherche de sponsor shirt/stadium.
- Certains libellés/roles très denses.

---

## 12. Ce qu'Euro Foot Manager devrait reprendre

### P0 — corrections à fort impact

1. **Familiarité de rôle + auto-composition**
   - Ajouter un `roles_level` 0–10 par rôle.
   - Calculer `note_rôle × malus_familiarité`.
   - Interdire ou pénaliser fortement un slot sous un seuil.
   - Optimiser les 11 slots par échanges, pas seulement par overall.
   - Toujours préserver une composition manuelle valide.

2. **Notes de match par joueur**
   - Note de départ 6,0.
   - But, passe, carton, clean sheet, tirs, arrêts.
   - Dérive par minute.
   - Utiliser ces notes pour la forme, le moral et la progression.

3. **Calibrer le moteur**
   - Adopter une force compressée puis exponentielle, avec taper.
   - Avantage domicile plus réaliste (`1,08–1,12`).
   - Faire en sorte que **toutes** les tactiques aient un effet.
   - Éviter qu'une mentalité « attaque » soit automatiquement perdante.

4. **Marché profond**
   - Recherche/filtres sur tout l'effectif mondial, pas 22 joueurs.
   - Disponibilité selon la note.
   - Prix demandé = valeur × importance du club.
   - Besoins des clubs IA, prêts avec option/obligation.
   - Offres entrantes pour les joueurs du joueur.

5. **Fatigue, rotation, blessures**
   - Drain par poste, récupération, effet sur la note.
   - Blessures de 4–90 jours.
   - Remplacements IA et rotation.
   - La profondeur d'effectif doit compter.

### P1 — profondeur de gestion

6. **Négociation de contrat**
   - Tension, contre-offres, prime à la signature, clause, promesse de rôle.
   - Salaire demandé basé sur la note et l'âge.

7. **Staff et infrastructures**
   - Coach, coach académie, scout.
   - 5–10 structures spécialisées, pas 22.
   - Effets lisibles : entraînement, blessures, moral, revenus.

8. **Finance mensuelle**
   - TV, sponsors, merchandising, salaires quotidiens.
   - Prix des billets et affluence.
   - Sponsors avec paiement upfront/annual/monthly.

9. **UX**
   - Rapport pré-match.
   - Onglets stats live.
   - Fiche joueur avec explication de la note de rôle.
   - Hub résultats/classements.

### P2 — plus tard

10. Académie/scouting avec fourchettes de potentiel.
11. Coefficients continentaux et World Cup.
12. Mode carrière joueur (très gros chantier, pas prioritaire).
13. Match 3D (inutile pour EFM, la 2D suffit).

---

## 13. Ce qu'il ne faut pas copier

- L'absence de potentiel et de déclin.
- Les tactiques inertes.
- La mentalité qui pénalise toute prise de risque.
- L'auto-composition opaque.
- Les pubs sur des actions de gestion.
- La prolifération d'écrans.
- Le copier-coller d'assets ou de code propriétaire.

---

## 14. Vérifications et fichiers

- APK : `base.apk`, `split_assetPackInstallTime.apk`.
- Scripts décompilés : `recovered/` (543 fichiers).
- Pack réel : `datapack_aug2026.bin` (gzip → JSON colonnaire, 13,1 Mo).
- Captures : `fl-home-*.png`, `fl-squad*.png`, `fl-negotiate*.png`,
  `fl-sponsor*.png`, `fl-live-*.png`, `fl-formation*.png`.

---

## 15. Conclusion

FootLord est un jeu **data-driven** très complet, avec un moteur de match
simplifié mais bien calibré, une économie fortement basée sur la valeur des
joueurs, et une UX dense mais cohérente.

Ses meilleures idées pour Euro Foot Manager :

- la familiarité de rôle ;
- les notes de match événementielles ;
- la forme basée sur les 5 dernières notes ;
- le marché profond avec disponibilité et prix d'importance ;
- la fatigue et la rotation ;
- la négociation avec tension et promesse de rôle.

Ses défauts à éviter :

- potentiel absent ;
- tactiques inertes ;
- auto-composition qui sépare familiarité et qualité ;
- mentalité pénalisante ;
- pubs sur la gestion.

La prochaine étape recommandée pour EFM est un **sprint P0** :
familiarité + auto-composition + notes de match + calibration du moteur.
C'est ce qui changera le plus la sensation de jeu, sans ajouter de complexité
inutile.
