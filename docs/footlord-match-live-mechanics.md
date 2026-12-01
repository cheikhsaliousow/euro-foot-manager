# FootLord — mécaniques du match en direct

Reverse engineering de `screens/match_screen.gd`, `components/boxes/match_boxes.gd`,
`match_row_stats.gd` et des écrans de résumé. Adaptation EFM sur mobile paysage.

## 1. Structure FootLord

L’écran de match FootLord s’organise autour de quatre onglets :

| Onglet | Contenu |
|---|---|
| Live | scores des autres matchs de la journée |
| Commentary | fil des actions, buts, cartons, arrêts, corners |
| Stats | possession, tirs, xG, corners, fautes, passes |
| Lineups | compositions, terrain, remplaçants |

En paysage :

- score dans la barre haute ;
- onglets dans un rail vertical gauche ;
- contenu du match au centre ;
- commandes dans une colonne droite.

EFM reprend cette structure avec :

- **Fil du match** ;
- **Direct** (autres matchs de la journée, scores révélés au fil du match) ;
- **Statistiques** ;
- **Compositions** ;
- **Tactique** ;
- **Notes** en fin de match.

## 2. Temps additionnel

FootLord ne possède **aucun système de temps additionnel** : son horloge va de
0 à 90 minutes. EFM ajoute un système fiable, calculé à partir du match.

### Calcul

Temps additionnel de la première mi-temps :

```text
1 + buts_de_la_1re_mi-temps
  + cartons_de_la_1re_mi-temps / 2
  + 1 aléatoire (25 %)
borné entre 1 et 6 minutes
```

Temps additionnel de la seconde mi-temps :

```text
2 + buts_de_la_2e_mi-temps
  + cartons_de_la_2e_mi-temps / 2
  + 1 si l'écart au score est ≤ 1
  + 1 aléatoire (35 %)
borné entre 2 et 8 minutes
```

### Buts dans le temps additionnel

Les buts ne sont pas seulement décoratifs :

- une chance de but est tirée pour chaque minute additionnelle ;
- la probabilité utilise le `lambda` de l'équipe et la décroissance
  `0,667^buts_déjà_marqués` ;
- un but inscrit à `45+2` ou `90+4` **modifie réellement le score**, les notes,
  les statistiques de buts et le classement.

### Affichage

- horloge : `45+2'`, `90+4'` en ambre ;
- phase : `Temps additionnel` ;
- fil : carte `TEMPS ADD. +4 minutes de temps additionnel` ;
- événements : `45+1'`, `90+3'` ;
- mi-temps déclenchée à `45 + temps additionnel` ;
- fin déclenchée à `90 + temps additionnel`.

Exemple mesuré sur téléphone, écran 800 × 360 :

```text
45+6'   TEMPS ADD.   +6 minutes de temps additionnel
45+6'   MI-TEMPS     Mi-temps · 2 : 2
90+4'   TEMPS ADD.   +4 minutes de temps additionnel
90+4'   FIN          Fin du match · 2 : 3
```

## 3. Onglet Direct

L’onglet **Direct** reprend l’onglet « Live » de FootLord :

- tous les autres matchs de la journée ;
- logo, nom, score, logo, nom ;
- scores révélés progressivement selon la minute du match en cours ;
- score final dès la fin du match.

Les buts des autres matchs sont générés une seule fois à l’ouverture du match,
puis révélés à leur minute. L’onglet ne relance pas les autres rencontres.

## 4. Autres mécaniques déjà alignées

- pause / reprise ;
- vitesse 1× / 2× / 4× ;
- remplacements (5 maximum) ;
- changement de formation et de consigne ;
- notes des joueurs en fin de match ;
- statistiques live ;
- compositions et terrain ;
- retour au vestiaire.

## 5. Mesures mobiles

Sur le TECNO KE5, 800 × 360 :

| Élément | Valeur |
|---|---:|
| Carte de match | 800 × 360 |
| En-tête | 66 px |
| Rail gauche | 86 px |
| Rail droit | 118 px |
| Fil du match | 518 × 266 px |
| Onglets visibles | 5 dans le rail, Notes en fin de match |

## 6. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | calcul du temps additionnel, buts additionnels, résultat |
| `js/ui.js` | horloge `45+x` / `90+x`, fil, onglet Direct, onglets |
| `css/result.css` | grille paysage, rails, cartes temps additionnel |
| `docs/footlord-match-mobile-layout.md` | mise en page mobile |
| `docs/footlord-match-live-mechanics.md` | ce document |
