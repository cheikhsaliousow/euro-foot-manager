# FootLord — contrats joueurs et fins de contrat

Reverse de `next_season_helper.gd` (`_phase_renew_ai_contracts`,
`_phase_retirements`, `_phase_fill_user_squad`) et de l’alerte
`make_contract_expiration_advise_row`.

## 1. Fonctionnement FootLord

- **Clubs IA** : tous les contrats arrivant à échéance dans l’année
  sont renouvelés automatiquement (sauf joueurs qui prennent leur
  retraite).
- **Club du joueur** : les contrats ne sont **pas** renouvelés
  automatiquement. Le manager reçoit une alerte pour les joueurs dont
  le contrat se termine dans les 365 jours.
- À l’échéance :
  - le joueur prend sa retraite s’il y est éligible ;
  - sinon il quitte le club et devient **agent libre**.
- L’effectif est ensuite complété avec des jeunes du centre de
  formation pour rester valide.

## 2. Ce qui a été repris dans EFM

- Les contrats du joueur sont décrémentés chaque saison.
- **Fin de l’auto-prolongation** des joueurs de l’utilisateur : un
  joueur dont le contrat arrive à zéro quitte le club librement.
- Les clubs IA renouvellent automatiquement **tous** leurs contrats
  arrivant à échéance, comme `_phase_renew_ai_contracts` dans FootLord.
- Les départs libres sont enregistrés dans l’historique des transferts
  (« Agent libre », indemnité 0).
- Si l’effectif descend sous 18 joueurs, il est complété avec les
  jeunes du centre puis, si nécessaire, avec de jeunes promotions.
- Nouveau panneau **Contrats** dans l’onglet Effectif :
  - liste de tous les joueurs à un an ou moins de contrat ;
  - âge, note, salaire ;
  - bouton **Prolonger** qui ouvre la négociation existante.
- L’assistant de fin de saison affiche un avertissement
  **Contrats à échéance** avec les noms avant de lancer la saison.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | expiration des contrats, agents libres, complément d’effectif |
| `js/ui.js` | panneau Contrats, avertissement de fin de saison |
| `docs/footlord-player-contracts.md` | ce document |
