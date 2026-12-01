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
passes sont comptés depuis les événements de type **but**, temps additionnel
inclus.

### Toutes les compétitions

La même fiche s’ouvre après :

- un match de championnat ;
- un match amical (onglets Résultats / Classement masqués) ;
- un tour de coupe nationale ou de coupe de la Ligue ;
- une journée de Ligue des champions ou de Ligue Europa ;
- un match continental (CAF, Libertadores, AFC, CONCACAF) ;
- la Supercoupe UEFA.

Les compétitions à élimination affichent le verdict **Qualifié** ou
**Éliminé** aux tirs au but le cas échéant. Les statistiques sont calculées
par le moteur pour chaque match, y compris les rencontres simulées.

### Forfait

Un forfait ouvre aussi la fiche d’après-match :

- score 0-3 ;
- verdict **Forfait** ;
- aucun homme du match ;
- résultats de la journée ;
- classement ;
- bouton Continuer.

## 3. Plein écran mobile

La fenêtre après-match est maintenant réellement plein écran en paysage :

```text
.post-panel {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  max-height: none;
  border-radius: 0;
  padding: env(safe-area-inset-*);
  display: flex;
  flex-direction: column;
}
```

Sur le TECNO KE5, 800 × 360 :

| Zone | Hauteur |
|---|---:|
| Carte | 800 × 360 |
| En-tête | 69 px |
| Onglets | 27 px |
| Corps | 221 px |
| Pied | 44 px |

Le corps est le seul élément qui défile. Le classement complet (20 lignes)
défile dans ces 221 px sans être coupé.

Un garde de **450 ms** empêche le double événement tactile de refermer
immédiatement la fenêtre après le clic sur « Retour au vestiaire ».

## 4. Tests téléphone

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

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | capture du résultat, MVP, résultats, classement |
| `css/result.css` | fenêtre après-match |
| `index.html` | modale `post-match-modal` |
| `docs/footlord-post-match.md` | ce document |
