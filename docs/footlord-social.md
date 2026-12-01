# FootLord — réseaux sociaux et presse

Reverse de `social_screen.gd`, `social_factory.gd`, `social_types.gd`
et `post_card.gd`.

## 1. Fonctionnement FootLord

Le club vit aussi en dehors du terrain :

- des **publications** après chaque match, signature, blessure,
  trophée ou événement de saison ;
- des **personas** : ultras, supporters, consultants, rivaux, haters ;
- des **réactions** (j’aime, commentaires) ;
- une **ambiance des supporters** qui monte avec les résultats ;
- des **interviews d’avant-match** et des réponses de presse qui
  influencent le moral, le conseil et les supporters.

## 2. Ce qui a été repris dans EFM

Une nouvelle rubrique **Réseaux** :

- **Ambiance des supporters** : jauge de 0 à 100, qui influence aussi
  la fréquentation du stade.
- **Fil du club** : publications après les matchs (victoire, nul,
  défaite), signatures, départs, blessures et trophées, avec auteur,
  date et j’aime.
- **Conférence de presse** : proposée tous les 3 matchs, avec une
  question et trois réponses possibles.
  - Chaque réponse modifie le **conseil**, le **moral** et les
    **supporters**.
  - Le choix est publié dans le fil.
- Bouton pour ouvrir la conférence quand elle est disponible.

## 3. Effets

- Victoire : ambiance en hausse.
- Défaite : ambiance en baisse.
- Arrivée : hausse ; départ : baisse.
- Trophée : forte hausse.
- Conférence : selon la réponse, effet sur la confiance du conseil,
  la morale du groupe et l’ambiance.
- L’affluence au stade suit l’ambiance des supporters.

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | état social, publications, conférence, effets |
| `js/ui.js` | vue Réseaux, fil et conférence |
| `index.html` | section de la vue |
| `docs/footlord-social.md` | ce document |
