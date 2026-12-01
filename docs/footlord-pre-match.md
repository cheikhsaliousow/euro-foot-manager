# FootLord — avant-match

Reverse de `pre_match_screen.gd`.

## 1. Fonctionnement FootLord

Avant chaque rencontre, FootLord ouvre un écran de contrôle :

- informations du match (compétition, date, stade) ;
- les deux équipes : écusson, classement, forme, joueur clé ;
- onglet **Équipe** : composition, tactique, joueurs indisponibles
  (blessés, suspendus) ;
- onglet **Adversaire** : forme, classement, effectif ;
- bouton **Jouer le match** et bouton **Simuler**.

## 2. Ce qui a été repris dans EFM

Un écran **Avant-match** s’ouvre avant chaque rencontre :

- compétition, date et stade ;
- les deux équipes avec écusson, classement, points, forme et joueur clé ;
- votre OVR moyen, votre système et le nombre d’indisponibles ;
- rappel des consignes : style, état d’esprit, stratégie de
  remplacements ;
- liste des joueurs indisponibles (blessés ou en sélection) ;
- boutons **Coup d’envoi** et **Tactique**.

Il s’applique à toutes les compétitions : championnat, amical, coupe,
Ligue des champions, Ligue Europa, compétitions continentales.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | écran avant-match et redirection vers le match |
| `index.html` | fenêtre dédiée |
| `docs/footlord-pre-match.md` | ce document |
