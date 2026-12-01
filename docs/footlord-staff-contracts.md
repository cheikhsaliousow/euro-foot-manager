# FootLord — contrats et renouvellement du staff

Reverse de `staff_helper.gd` (`contract_request`, `renewal_request`,
`expiring_staff_ids`, `not_interested_in_contract`) et de
`staff_negotiation_screen.gd` (négociation de prolongation).

## 1. Fonctionnement FootLord

- Un membre du staff signe un contrat à durée déterminée.
- **Expiration** : quand la date de fin est atteinte, le membre est
  simplement supprimé de l’effectif (`check_staff_expiration`).
- **Alerte** : `expiring_staff_ids` liste les contrats qui se terminent
  dans les 365 prochains jours.
- **Durée demandée selon l’âge** (`contract_request`) :
  - moins de 50 ans : 5 ans ;
  - moins de 60 ans : 4 ans ;
  - moins de 65 ans : 3 ans ;
  - moins de 70 ans : 2 ans ;
  - 70 ans et plus : 1 an.
- **Prolongation** (`renewal_request`) : la durée offerte est la
  différence entre la durée totale souhaitée et le temps restant, avec
  un minimum de 1 an s’il reste 2–3 ans, et de 2 ans s’il reste 0–1 an.
  La durée finale ajoute ces années à l’échéance actuelle.
- **Salaire demandé** : salaire de référence du poste (valeur du membre)
  × 1,2.
- **Refus de négocier** (`not_interested_in_contract`) : si la valeur
  du membre dépasse celle de l’équipe de plus de 5 points et que
  l’équipe est sous 86, il ne souhaite pas prolonger.
- **Négociation** : le club propose un salaire et une durée ; une offre
  trop basse est refusée, une offre proche donne une contre-proposition.
  La durée doit rester à ±1 an de la demande.

## 2. Ce qui a été repris dans EFM

- Fin de l’auto-prolongation automatique (+5 % sur 3 ans).
- `processStaffContracts` :
  - supprime les membres arrivés au terme de leur contrat ;
  - fait vieillir le staff d’un an chaque saison ;
  - ajoute une alerte dans la messagerie pour les contrats qui se
    terminent en fin de saison.
- Panneau **Contrats à renouveler** dans l’onglet Staff de Mon club :
  - nom, poste, âge, échéance ;
  - durée et salaire demandés ;
  - boutons **Prolonger** et **Laisser partir** ;
  - badge sur l’onglet Staff.
- Fenêtre de renouvellement : salaire proposé, durée (demande ±1 an),
  contre-proposition, refus, budget insuffisant.
- Un membre non prolongé quitte le club à la fin de la saison.
- Un membre qui se juge au-dessus du club refuse de prolonger.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | expiration, durée, salaire, refus, négociation |
| `js/ui.js` | panneau de renouvellement, fenêtre, actions |
| `index.html` | fenêtre `renew-modal` |
| `docs/footlord-staff-contracts.md` | ce document |
