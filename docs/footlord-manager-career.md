# FootLord — carrière du manager, limogeage, offres et prêts bancaires

Reverse engineering de `manager_contract.gd`, `manager_screen.gd`,
`manager_offers_screen.gd`, `career_transition_helper.gd`,
`home_screen.gd`, `ask_loan_screen.gd`, `loan_details_screen.gd` et
`finance_helper.gd`.

## 1. Contrat du manager

FootLord donne au manager :

- un contrat initial de **2 saisons** ;
- **1 à 3 saisons** selon l’écart entre sa compétence et la valeur de
  l’effectif du club ;
- un renouvellement automatique si la confiance de fin de saison est
  **≥ 70 %** ;
- une fin de contrat sinon, avec obligation de trouver un nouveau club.

Repris dans EFM :

- contrat initial de 2 saisons à la création de la carrière ;
- durée de 3 saisons pour un club plus faible que le niveau du manager,
  2 saisons à niveau équivalent, 1 saison pour un club plus huppé ;
- renouvellement si la confiance est ≥ 70 % au changement de saison ;
- sinon le manager devient **sans contrat** et doit signer ailleurs.

## 2. Confiance et limogeage

FootLord vérifie la confiance à chaque avancement :

- confiance ≤ **50** ;
- au moins **3 matchs** restants ;
- au moins **30 jours** avant la fin de saison.

Si les conditions sont réunies, le manager est limogé et l’écran des
offres s’ouvre immédiatement.

Repris dans EFM :

- confiance = 60 % confiance du conseil + 40 % écart au classement visé ;
- avertissement visible sous 50 % ;
- limogeage au prochain avancement si la confiance est ≤ 50 % ;
- période de grâce de 5 journées après une signature ;
- en cas de limogeage : actualité, statut « Limogé », offres générées,
  bouton de jeu bloqué jusqu’à la signature.

## 3. Offres d’autres clubs

FootLord construit un vivier de clubs :

- clubs dont la confiance est inférieure à 70 ;
- clubs proches de la compétence du manager (± quelques points) ;
- quelques clubs plus faibles pour relancer sa carrière.

Le manager peut :

- accepter une offre et changer de club ;
- rester dans son club (offre de prolongation si la confiance est bonne) ;
- démissionner, ce qui ouvre immédiatement les offres.

Repris dans EFM :

- 4 clubs proches du niveau du manager + 2 clubs plus faibles ;
- offres valables 21 jours ;
- offres spontanées en cours de saison selon la confiance ;
- offre de prolongation quand la confiance est ≥ 70 % ;
- signature immédiate : changement de club, d’effectif, de championnat,
  d’infrastructures, de staff et de sponsors.

## 4. Démission

FootLord refuse la démission :

- moins de **3 matchs joués** avec le club ;
- moins de **30 jours** depuis la prise de fonction ;
- moins de **3 matchs** restants ;
- moins de **30 jours** avant la fin de saison.

EFM applique les mêmes règles et affiche la raison du refus. Une
démission acceptée ouvre la liste des offres.

## 5. Changement de club en cours de saison

Quand un manager signe ailleurs :

- le club quitté récupère l’ancien entraîneur ;
- le nouveau club fournit son effectif, son budget et son objectif ;
- les installations, le staff, l’académie et les sponsors sont ceux du
  nouveau club ;
- le championnat du nouveau club est simulé jusqu’à la date courante ;
- les coupes et l’Europe sont rattrapées pour ne pas empiler les matchs ;
- l’historique de carrière enregistre le départ et l’arrivée.

## 6. Prêts bancaires

FootLord autorise un prêt par club :

- plafond : **25 % de la valeur de l’effectif + 50 % de la trésorerie** ;
- taux de base **5 %**, majoré par le montant (jusqu’à ×2,5) et par la
  durée (jusqu’à ×2,5) ;
- durée de 1 à 3 saisons ;
- mensualité = capital × (1 + taux) / nombre de mois ;
- remboursement mensuel prélevé sur la trésorerie ;
- remboursement anticipé possible ;
- le prêt est rattaché au club : changer de club l’abandonne.

Repris dans EFM :

- panneau **Prêt bancaire** dans Finances ;
- plafond et taux identiques ;
- durée de 3 à 24 mois ;
- mensualité prélevée chaque mois, trace dans le compte de résultat ;
- remboursement anticipé avec confirmation ;
- prêt soldé automatiquement à l’échéance.

## 7. Panneau d’accueil

Les panneaux **Matchs amicaux**, **Prochains matchs** et **Calendrier**
sont regroupés dans une seule barre :

- la barre de dates animée **Calendrier** reste en haut de l’accueil ;
- un appui sur la barre ouvre le calendrier complet ;
- le bouton d’action (**Continuer / Jouer**) fait avancer la barre ;
- les amicaux, coupes et Europe y apparaissent comme échéances ;
- aucun doublon de liste sur l’accueil.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | contrat, confiance, limogeage, offres, changement de club, prêts |
| `js/ui.js` | panneau d’accueil unique, espace Carrière, prêt bancaire |
| `index.html` | vue Carrière et fenêtre de prêt |
| `docs/footlord-manager-career.md` | ce document |
