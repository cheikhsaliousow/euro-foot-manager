# FootLord — messagerie et annonces

Reverse de `messages_helper.gd`, `messages_screen.gd` et du centre de
nouvelles.

## 1. Fonctionnement FootLord

Toutes les informations du club arrivent sous forme de **messages** :

- résultat de match, buts, bonus ;
- tours de coupe et compétitions internationales ;
- transferts, contrats, prêts ;
- blessures, moral, suspensions ;
- sponsors, finances, primes ;
- objectifs du conseil, limogeage, démission ;
- jeunes promus, académie, staff.

Chaque message possède :

- un **type** (match, argent, personne, transfert, trophée, sponsor,
  équipe) avec sa couleur et son icône ;
- un **titre**, un **contenu**, une **date** ;
- un état **lu / non lu** ;
- parfois une action directe (accepter une offre, ouvrir un joueur).

L’écran Messagerie affiche la liste, les non-lus, le détail et les
actions. Il n’y a pas de flux d’actualités séparé : les annonces sont des
messages.

## 2. Ce qui a été repris dans EFM

- Les **annonces du club** (`state.news`) sont intégrées à la boîte de
  réception : elles apparaissent dans la liste avec les offres de
  sponsors.
- Chaque annonce reçoit une icône selon son sujet (match, transfert,
  finances, trophée, effectif, direction).
- Couleur par ton : vert (bonne nouvelle), rouge (mauvaise), bleu
  (information).
- Les annonces sont **non lues** jusqu’à leur ouverture, puis marquées
  comme lues.
- Filtres : **Tous**, **Non lus**, **À traiter**, **Historique**.
- Le badge de la barre du haut compte les messages **et** les annonces
  non lues.
- Le lecteur d’annonce affiche le titre, la date, l’auteur et le texte.
- « Tout lire » marque aussi les annonces comme lues.
- Une annonce peut être supprimée comme un message.

## 3. Barre du haut

- Le bouton **Actualités** séparé est retiré : tout passe par la
  messagerie.
- Les badges de compteur restent à l’intérieur de la pastille (plus de
  découpe).
- Les infobulles natives (`title`) sont supprimées de la barre.

## 4. Couleurs des indicateurs du club

Chaque chiffre de la carte du club a sa propre couleur :

| Indicateur | Bon | Moyen | Critique |
|---|---|---|---|
| Classement | violet | ambre | rouge |
| Budget | vert | ambre | rouge |
| Moral | bleu ciel | ambre | rouge |
| Conseil | or | orange | rouge |

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | date des annonces |
| `js/ui.js` | messagerie fusionnée, couleurs, barre du haut |
| `css/game.css` | badges et avatars d’annonces |
| `docs/footlord-mail.md` | ce document |
