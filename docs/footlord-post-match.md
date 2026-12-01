# FootLord — après-match

Reverse engineering du flux qui se déclenche quand le match vient de se
terminer.

## 1. Séquence FootLord

```text
fin du match
  ↓
MVP match screen
  ↓ Continuer
Post-match summary
  ├─ onglet Résultats
  └─ onglet Classement
  ↓ Continuer
Accueil
```

### MVP match screen

`mvp_match_screen.gd` affiche :

- le score final dans la barre haute ;
- le visage du joueur ;
- son nom ;
- le titre « Homme du match » ;
- sa note ;
- ses buts et passes décisives ;
- un bouton **Continuer**.

Le MVP est le joueur avec la meilleure note du match, toutes équipes
confondues. Les statistiques du joueur sont comptées depuis les événements du
match.

### Post-match summary

`post_match_summary_screen.gd` affiche deux onglets :

| Onglet | Contenu |
|---|---|
| Résultats | tous les matchs de la journée, avec scores |
| Classement | le classement mis à jour |

Chaque ligne de résultat peut être ouverte pour voir le résumé détaillé du
match. Un bouton **Continuer** ramène à l’accueil.

## 2. Ce qui a été repris dans EFM

Après le coup de sifflet final, le bouton **Retour au vestiaire** ouvre une
fenêtre **Après-match** :

- score final et verdict (victoire / nul / défaite) ;
- **Résumé** :
  - homme du match ;
  - note ;
  - buts et passes décisives ;
  - possession, tirs, tirs cadrés, xG, corners ;
- **Résultats** :
  - tous les matchs de la journée ;
  - le match de l’utilisateur est surligné ;
- **Classement** :
  - classement complet ;
  - ligne du club surlignée ;
- bouton **Continuer** qui revient à l’accueil.

Le MVP est calculé sur les notes officielles du moteur de match. Les buts et
passes sont comptés depuis les événements, temps additionnel inclus.

## 3. Tests téléphone

Match Newcastle 3-2 Arsenal :

| Élément | Résultat |
|---|---|
| Score | 3 - 2 |
| Verdict | Défaite |
| MVP | Toby Smith, 7.8 |
| Buts du MVP | 3 |
| Statistiques | possession, tirs, cadrés, xG, corners |
| Résultats | 10 matchs, match utilisateur surligné |
| Classement | 20 lignes, club surligné |
| Continuer | retour à l’accueil |
| Sauvegarde | restaurée à l’octet près après tests |

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | capture du résultat, MVP, résultats, classement |
| `css/result.css` | fenêtre après-match |
| `index.html` | modale `post-match-modal` |
| `docs/footlord-post-match.md` | ce document |
