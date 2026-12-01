# FootLord — offres de sélection nationale

Reverse de `national_offer_helper.gd`, `home_screen.gd`
(`_navigate_to_national_offers`) et `call_ups_screen.gd`.

## 1. Fonctionnement FootLord

Un manager peut aussi devenir **sélectionneur national**.

- Des offres arrivent selon la **force de la sélection** comparée à la
  compétence du manager :
  - jusqu’à 4 sélections proches de son niveau ;
  - jusqu’à 6 sélections plus faibles.
- Une offre propose une durée de contrat.
- Le manager peut accepter ou refuser.
- S’il est déjà sélectionneur, il peut être limogé si les objectifs de
  la sélection ne sont pas atteints.
- Le sélectionneur **convoque 23 joueurs** pour composer son groupe.
- La force de la sélection dépend des joueurs convoqués.

## 2. Ce qui a été repris dans EFM

- **Panneau Sélection nationale** dans l’espace Carrière :
  - aucune offre : bouton **Chercher une sélection** ;
  - offres : nom du pays, force, durée, bouton **Accepter** ;
  - en poste : nom, force, bouton **Gérer la sélection** et
    **Démissionner**.
- Génération d’offres basée sur la force des nations et la réputation
  du manager.
- **Onglet Sélections** : panneau « Votre sélection » avec les
  23 convoqués et le bouton **Composer la liste**.
- Fenêtre de convocation : liste des meilleurs joueurs de la nation,
  cases à cocher, 23 maximum, 16 minimum.
- La force de la sélection est recalculée à partir des 11 meilleurs
  convoqués et influence les compétitions nationales.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | offres, poste, convocations, force |
| `js/ui.js` | panneau Carrière, onglet Sélections, fenêtre de liste |
| `index.html` | fenêtre des convoqués |
| `docs/footlord-national-job.md` | ce document |
