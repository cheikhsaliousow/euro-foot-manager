# FootLord — entraînement, consignes et carrière

Reverse de `player_skill_growth.gd`, `structures_helper.gd`,
`dialog_tactics.gd`, `match_engine.gd` et `manager_screen.gd`.

## 1. Entraînement (remplace l’ancien système)

FootLord ne fait pas lancer de séance : la progression est
**automatique et mensuelle**.

- Un point de progression tous les **30 jours**.
- Chaque joueur progresse selon :
  - son âge (déclin après 15 ans) ;
  - son rôle et son second rôle ;
  - la valeur du joueur (les meilleurs progressent moins vite) ;
  - le moral ;
  - la qualité de l’entraîneur ;
  - les installations (terrains, préparation, académie) ;
  - son temps de jeu et ses notes de match.
- Un joueur **blessé** progresse à moitié et perd un peu de niveau.
- Les jeunes de l’académie ont leur propre programme.

Dans EFM :

- l’ancien système (une séance par journée, focus, intensité, plans
  individuels) est **retiré** ;
- l’écran Entraînement devient un tableau de bord :
  - prochain point de progression ;
  - qualité du staff, niveau des terrains ;
  - attributs DEF / PAS / TIR / VIT / PHY / MEN par joueur ;
  - gain du dernier point mensuel ;
  - condition et blessures.

## 2. Consignes et état d’esprit (remplace l’ancien système)

FootLord propose :

- **8 styles de jeu** : contre, possession, jeu direct, pressing,
  équilibré, jeu long, tiki-taka, bus défensif ;
- une **mentalité** de 0,2 à 0,8 (très défensif → très offensif) ;
- un réglage des **tirs** (bas, équilibré, haut).

Ces réglages modifient réellement la force offensive, la force
défensive et le volume de tirs. Le style compare les qualités de
l’équipe (vitesse, passe, physique, défense) à celles de l’adversaire.

Dans EFM :

- l’ancien panneau à trois consignes est remplacé par :
  - une grille de 8 styles ;
  - une échelle de 5 états d’esprit ;
  - trois réglages de tirs ;
  - un résumé d’impact en attaque et en défense.
- Pendant le match, les consignes restent modifiables.
- Effets mesurés : bus défensif ≈ −20 % attaque / +20 % défense ;
  pressing haut ≈ +20 % attaque / −5 % défense ; tiki-taka offensif
  ≈ +20 % attaque / −15 % défense.

## 3. Carrière (comme FootLord)

L’écran Carrière reprend les informations du manager FootLord :

- **profil** : nom, âge, nationalité, style, réputation, saisons au
  club ;
- **contrat** : durée, fin de contrat, confiance du conseil ;
- **bilan** : victoires / nuls / défaites (carrière et saison) ;
- **objectif du conseil** : objectif, texte et position actuelle ;
- **palmarès** : trophées remportés ;
- **offres** des clubs et **démission** ;
- **parcours** : changements de club.

## 4. Corrections d’interface

- **Marché du joueur** : les interrupteurs sont remplacés par des
  **carrés à cocher**. L’activation ne reconstruit plus toute la page :
  la fenêtre reste ouverte, sur le même onglet, sans saut.
- **Capitaine** : le menu flottant est remplacé par une **liste native**
  fiable sur mobile. Choisir un joueur le désigne immédiatement.

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | progression mensuelle, consignes, bilan manager |
| `js/fl-academy.js` | blessure prise en compte dans la progression |
| `js/ui.js` | écran entraînement, consignes, carrière, marché, capitaine |
| `docs/footlord-training-tactics.md` | ce document |

## 6. Stratégie de remplacements (FootLord)

`dialog_tactics.gd` et `match_engine.gd` prévoient un rythme de
remplacements :

- **Tôt** : entrées dès la 46e–65e minute ;
- **Normal** : 60e–85e minute ;
- **Tardif** : 75e–89e minute ;
- **Jamais** : aucun remplacement automatique.

Le rythme s’adapte au score : une équipe menée fait entrer plus tôt.
Cinq remplacements maximum, choix par poste, joueur le plus fatigué
sorti en priorité.

Dans EFM :

- la stratégie se règle dans **Tactique → Remplacements** ;
- le plan de remplacement est calculé au fil du match selon le score ;
- « Résultat » applique aussi les remplacements restants avant la fin ;
- le capitanat est réattribué automatiquement si le capitaine sort.
