# FootLord — moral, rôles et staff

Reverse de `morale_helper.gd`, `staff_helper.gd`,
`staff_hiring_screen.gd` et `staff_negotiation_screen.gd`.

## 1. Rôles d’effectif et moral

FootLord attribue un **rôle** à chaque joueur :

- Cadre, Titulaire, Rotation, Remplaçant, Espoir, Jeune, Indésirable.

La morale de chaque joueur est calculée à partir de :

- **temps de jeu** par rapport au rôle (part cible : 80 %, 60 %, 35 %,
  12 %, 25 %, 5 %, 0 %) ;
- **forme** récente (notes de match) ;
- **salaire** comparé au salaire attendu ;
- **résultats** de l’équipe ;
- **contrat** court (moins d’un an) pour les cadres ;
- **capitanat** (bonus) ;
- rôle **Indésirable** (malus).

La morale évolue chaque **semaine** vers cette cible.

## 2. Demandes des joueurs

Quand la morale reste très basse, un joueur ouvre une **demande** :

- **plus de temps de jeu**, ou
- **revalorisation salariale**.

Il fixe une échéance (30 jours). Le manager peut :

- **Accepter** : morale en hausse, rôle promu ou salaire revalorisé ;
- **Refuser** : morale en baisse et interdiction de redemander avant
  90 jours ;
- laisser passer l’échéance : morale en baisse.

Trois demandes peuvent être ouvertes en même temps au maximum.

## 3. Ce qui a été repris dans EFM

- Rôles d’effectif sur chaque joueur, modifiables dans sa fiche.
- Morale hebdomadaire calculée avec les composantes FootLord.
- Fiche joueur : rôle, moral, temps de jeu, forme, salaire vs attente,
  résultats.
- Demandes envoyées dans la **messagerie** (type « Vestiaire ») avec les
  boutons **Accepter** / **Refuser**.
- Badge de messagerie alimenté par les demandes non lues.

## 4. Staff

FootLord négocie chaque recrutement :

- le candidat a un salaire attendu ;
- offrir trop bas → refus ;
- offre proche → contre-proposition ;
- offre correcte → signature, avec prime et durée de contrat.

Dans EFM :

- le bouton **Recruter** ouvre une négociation (salaire annuel, durée,
  prime) ;
- le candidat accepte, contre-propose ou refuse ;
- une fois signé, il rejoint le staff avec son salaire et sa durée.

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | rôles, morale hebdomadaire, demandes, négociation staff |
| `js/ui.js` | fiche joueur, messagerie des demandes, staff |
| `docs/footlord-morale-staff.md` | ce document |
