# FootLord — négociation de transfert

Reverse de `negotiation_helper.gd`, `negotiation_screen.gd`,
`transfer_helper_realistic.gd` et `contract_signing_helper.gd`.

## 1. Principe FootLord

Une offre de transfert n’est pas acceptée ou refusée en un seul clic.
Elle se négocie en deux étapes :

1. **Indemnité de transfert** avec le club vendeur ;
2. **Contrat** avec le joueur (salaire, durée, rôle, prime).

### Réponse du club vendeur

Le club compare l’offre à son prix demandé. Plus l’écart est grand,
plus il a de chances de refuser ; plus l’offre est proche, plus il
contre-propose ou accepte.

- offre ≥ 99 % du prix : **acceptée** ;
- sinon tirage pondéré :
  - offre très basse → refus ;
  - offre moyenne → contre-offre « mauvaise » ou « bonne » ;
  - offre proche → acceptable.
- Une **tension** augmente à chaque refus ou contre-offre :
  - plus elle monte, plus les refus deviennent probables ;
  - à 100 %, les discussions sont **rompues**.
- Offrir **moins que la proposition précédente** est considéré comme
  insultant.
- Répéter **exactement la même offre** met fin aux discussions.
- Le prix demandé n’est pas affiché : seul le prix du marché sert de
  repère.

## 2. Ce qui a été repris dans EFM

- Deux étapes dans la même fenêtre :
  - **Étape 1** : indemnité, prix du joueur, tension en direct,
    contre-offres du club ;
  - **Étape 2** : contrat (salaire, durée, prime, rôle) une fois
    l’indemnité acceptée.
- Table de probabilités de FootLord reprise à l’identique:
  écart < 5 %, < 10 %, < 15 %, < 20 %, < 25 %, < 30 %, < 50 %, < 75 %.
- La tension modifie les probabilités par paliers (0,2 / 0,4 / 0,6 / 0,8).
- Refus si l’offre baisse ou si elle est répétée.
- Contre-offres calculées entre le prix demandé et l’offre.
- Le joueur négocie ensuite son salaire : contre-proposition ou refus
  si le salaire est trop bas, refus si le rôle promis est insuffisant.
- L’indemnité convenue est utilisée pour finaliser le transfert, avec
  la commission d’agent de 6 %.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | `submitFeeOffer`, `transferAskPrice`, tension, finalisation |
| `js/ui.js` | fenêtre de négociation en deux étapes |
| `docs/footlord-negotiation.md` | ce document |
