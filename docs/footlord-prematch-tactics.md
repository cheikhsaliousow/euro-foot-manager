# FootLord — tactique depuis l'avant-match

Reverse de `pre_match_screen.gd` (`_on_manage_lineup`,
`GlobalState.prematch_lineup_mode`) et de `tactics_screen.gd`
(`_in_match_mode`).

## 1. Fonctionnement FootLord

Depuis l'écran d'avant-match, le bouton de gestion de la composition
ouvre les tactiques **sans quitter le contexte du match** :

- le match et sa préparation restent en mémoire ;
- la composition, le système et les consignes sont modifiables ;
- on revient directement à l'avant-match, puis on lance la rencontre ;
- on ne repart pas dans le menu principal ou l'écran Tactique global.

Le même principe s'applique pendant le match : l'onglet Tactique reste
dans la fenêtre du match.

## 2. Ce qui a été corrigé dans EFM

Avant, le bouton **Tactique** de l'avant-match fermait la fenêtre et
renvoyait vers la page Tactique globale. Le contexte du match était
perdu.

Désormais :

- **Tactique** affiche un panneau de tactique **dans la fenêtre
  d'avant-match** ;
- les **20 systèmes** sont affichés directement dans le panneau : plus
  besoin du bouton « Changer » ni d'ouvrir une autre fenêtre ;
- l'**état d'esprit** est suivi du **style de jeu**, puis des tirs et
  des remplacements ;
- chaque famille a sa couleur : systèmes défensifs en bleu, équilibrés
  en vert, possession en turquoise, offensifs en rose ; styles, états
  d'esprit, tirs et remplacements sont également colorés ;
- les changements sont appliqués et sauvegardés immédiatement ;
- **Retour** ramène au résumé de l'avant-match ;
- **Coup d'envoi** lance le match depuis ce panneau ;
- aucun changement de page n'est effectué ;
- la fenêtre est **élargie** (jusqu'à 920 px) et organisée en **deux
  colonnes** pour éviter une page étroite et interminable.

L'onglet **Tactique** du match en direct reste également dans la
fenêtre du match.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | panneau tactique intégré à l'avant-match |
| `docs/footlord-prematch-tactics.md` | ce document |
