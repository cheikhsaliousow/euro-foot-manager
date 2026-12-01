# FootLord — sponsoring (refonte)

Reverse de `finances_screen.gd` (`_define_sponsor_offers`,
`_add_sponsor`), `finance_helper.gd` et des écrans de finances.

## 1. Modèle FootLord

- **4 emplacements** : principal, secondaire, maillot, stade.
- Pour un emplacement, FootLord propose **3 offres**, une par mode de
  paiement :
  - **immédiat** : tout le montant à la signature, au prorata de la
    saison restante ;
  - **annuel** : montant versé à la signature puis chaque saison ;
  - **mensuel** : montant divisé par 12 et versé chaque mois.
- Base de calcul : **masse salariale annuelle × pourcentage de
  l’emplacement** (10 %, 5 %, 7,5 %, 9 %).
- Multiplicateurs :
  - paiement : ×0,75 / ×1 / ×1,25 ;
  - durée : ×1 / ×1,1 / ×1,2.
- **Durée aléatoire de 2 à 4 saisons**.
- Chaque nouveau sponsor remplace l’emplacement ; les autres offres du
  même emplacement sont clôturées.
- Les marques sont uniques (pas deux fois la même dans le club).

## 2. Refonte dans EFM

- Les 8 emplacements EFM sont conservés (maillot, manche,
  équipementier, entraînement, stade, dos, short, officiel).
- Le pourcentage est dérivé du poids de l’emplacement :
  `10 % × poids` (maillot 10 %, manche 4,5 %, équipementier 8 %,
  stade 6 %, etc.).
- **3 offres par emplacement** : immédiat, annuel, mensuel.
- Durée de **2 à 4 saisons**.
- Valeur :
  `masse salariale annuelle × pourcentage × multiplicateur de paiement
  × multiplicateur de durée`, puis arrondie à 10 000 €.
- Paiement :
  - immédiat : crédité à la signature ;
  - annuel : crédité à la signature puis au début de chaque saison ;
  - mensuel : crédité chaque mois dans les finances.
- Le manager **démarche un emplacement** avec le bouton **Chercher**
  dans Finances : trois offres arrivent en messagerie.
- L’offre se lit et se signe depuis la messagerie :
  durée, mode de paiement, montant, total sur la durée.
- Après signature : carte du sponsor avec mode, montant et échéance.
- Les anciens contrats (prime + revenu par match) restent compatibles.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | génération des offres, signature, paiements, démarche |
| `js/ui.js` | bouton Chercher, cartes sponsors, lecteur d’offre |
| `docs/footlord-sponsors.md` | ce document |
