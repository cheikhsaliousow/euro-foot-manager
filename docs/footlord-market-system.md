# Le système de marché de FootLord, repris dans Euro Foot Manager

## 1. Principe général

FootLord ne propose pas un petit marché fixe de 20 joueurs. Il interroge une
**base mondiale** (45 622 joueurs dans le pack 2026/27) et affiche les joueurs
qui passent les filtres :

- poste / rôle ;
- âge ;
- note ;
- valeur marchande ;
- nationalité ;
- statut : transfert, prêt, agent libre, favoris ;
- nom ;
- tri par rôle, âge, note ou valeur.

Le marché n’est donc pas une liste inventée : c’est la base réelle, filtrée.

## 2. Les quatre statuts

| Statut | Signification |
|---|---|
| Transfert | Le club peut vendre, à un prix qui dépend de son importance |
| Prêt | Le club accepte de prêter, souvent un jeune ou un remplaçant |
| Agent libre | Aucun club, signature gratuite |
| Favoris | Joueurs suivis manuellement |

## 3. La disponibilité

Tous les joueurs ne sont pas disponibles. FootLord applique un filtre de
probabilité selon la note :

| Note | Disponibilité |
|---:|---:|
| < 80 | 100 % |
| 80–82 | 80 % |
| 82–85 | 73 % |
| 85–87 | 65 % |
| 87–88 | 55 % |
| 88–89 | 45 % |
| 89–90 | 35 % |
| 90–91 | 23 % |
| 91+ | 20 % |

Puis :

- un joueur transféré récemment est bloqué 120 jours ;
- un club avec moins de 21 joueurs ne vend pas ;
- un rôle déclaré « unsellable » ne part pas ;
- les clubs rivaux sont plus chers (`× 1,33`).

## 4. Le prix demandé

Le prix n’est pas la valeur marchande brute. C’est :

```
prix = valeur_marchande × importance_ask
```

`importance_ask` dépend :

- de l’écart entre le joueur et le niveau du club ;
- de l’âge ;
- du statut « sur la liste » (`× 0,8`) ;
- de la rivalité (`× 1,33`).

Exemple : un club faible qui possède une star demande beaucoup plus que la
valeur du joueur. C’est pour ça que Šeško valait 78 M€ dans le pack mais a coûté
111 M€.

## 5. La négociation

FootLord utilise une jauge de **tension** :

- offre trop basse : contre-offre ;
- offre très basse : rejet ;
- offre répétée sans changement : rejet ;
- offre qui baisse : rejet ;
- offre proche du prix demandé : acceptation ;
- tension qui monte : risque de rupture.

Le contrat se négocie séparément :

- salaire ;
- durée ;
- prime à la signature ;
- promesse de rôle ;
- clause de libération.

## 6. Les prêts

Un prêt peut inclure :

- 50 à 100 % du salaire pris en charge ;
- une option d’achat ;
- une obligation d’achat ;
- une indemnité de prêt.

Les jeunes et les remplaçants sont les cibles naturelles.

## 7. Les offres des clubs IA

Pendant le mercato, les clubs IA :

- analysent leurs besoins par rôle ;
- regardent la profondeur de l’effectif ;
- choisissent une cible ;
- paient 80–95 % du prix demandé ;
- utilisent le prêt pour les jeunes/remplaçants ;
- doivent avoir le budget pour les frais **et** un an de salaire.

Le joueur reçoit des offres pour ses propres joueurs. Une offre **n’est jamais
annoncée à l’avance** : elle apparaît le jour où le calendrier l’atteint, avec
une date d’expiration. Le calendrier affiche seulement le mot **OFFRE** ; le
club acheteur, le joueur et le montant ne se découvrent qu’en ouvrant l’offre.

### Statuts du joueur : le vrai mécanisme FootLord

Il n’existe **aucun bouton « Vendre »** sur la liste des joueurs. Le manager
ne vend pas directement : il choisit le statut du joueur, puis les clubs IA
viennent d’eux-mêmes.

La fiche joueur contient trois interrupteurs :

| Interrupteur | Effet |
|---|---|
| **Liste des transferts** | Les clubs peuvent envoyer une offre d’achat. Le joueur peut être mécontent d’être listé. |
| **Liste des prêts** | Les clubs peuvent demander le joueur en prêt. |
| **Bloquer les offres** | Aucune approche : coupe aussi les deux listes. |

Règles :

- **Bloquer les offres** est exclusif avec les deux listes.
- **Liste des transferts** et **Liste des prêts** peuvent être actifs ensemble.
- Un joueur listé attire les clubs ; un joueur non listé peut quand même
  recevoir une offre rare, sauf s’il est bloqué ou vient d’arriver (100 jours).
- Un joueur prêté sortant quitte l’effectif, son salaire est partagé, puis il
  revient à la fin de la saison sauf option/obligation d’achat levée.
- Une offre de prêt contient : part du salaire, prêt simple / option d’achat /
  obligation d’achat, et prix de l’option.

### Ce que montre l’écran quand on ouvre une offre

FootLord ouvre un écran de négociation en deux pages :

1. **Fiche du joueur** : nom, photo, club acheteur, âge, poste, note, valeur,
   salaire, statut de liste, puis bouton **NÉGOCIER** et **REFUSER**.
2. **Négociation** : bandeau de statut, carte **INDEMNITÉ DE TRANSFERT** avec
   *valeur marchande* et *leur offre*, sélecteur **VOTRE DEMANDE**, puis
   **ENVOYER L’OFFRE** (ou **ACCEPTER** si la demande rejoint l’offre) et
   **REFUSER**.

Le club acheteur peut :

- accepter votre demande ;
- refuser et maintenir son offre ;
- faire une contre-offre ;
- rompre les négociations si la tension monte ou si vous augmentez votre
  demande après avoir déjà négocié.

## 8. Ce qui a été repris dans EFM

### Marché dynamique

`generateMarket()` ne fabrique plus 22 joueurs « vitrine » ni de faux joueurs
étrangers. Il construit le marché à partir de la **base réelle déjà chargée**
dans la partie :

- tous les clubs de la ligue active ;
- l’autre division du même pays ;
- les agents libres.

Taille typique : **300 à 420 joueurs**.

### Disponibilité

EFM applique maintenant une probabilité proche de FootLord :

| Note | Disponibilité |
|---:|---:|
| ≤ 68 | 100 % |
| 69–72 | 95 % |
| 73–76 | 85 % |
| 77–80 | 72 % |
| 81–83 | 55 % |
| 84–85 | 42 % |
| 86–87 | 30 % |
| 88–89 | 20 % |
| 90+ | 12 % |

Bonus :

- contrat ≤ 1 an : +15 % ;
- âge ≥ 33 ans : +10 % ;
- joueur listé : +18 % ;
- club plus faible que le joueur : −10 % ;
- club plus fort que le joueur : +5 %.

### Prix d’importance

EFM utilise la même logique :

```
prix = valeur_EFM × 1,2 × facteur_âge × facteur_club
```

`facteur_club` monte quand le joueur est meilleur que son club, et baisse
quand il est moins bon. Un joueur listé a une remise de 18 %.

### Prêts

Les jeunes et les joueurs de complément peuvent apparaître en prêt :

- 50, 75 ou 100 % du salaire ;
- indemnité de prêt ;
- **prêt simple** : seulement pour les joueurs déjà prêtables ;
- **option d’achat** : possible pour un joueur prêté ou listé ;
- **obligation d’achat** : possible pour n’importe quel joueur, mais plus chère ;
- le club peut refuser si la part de salaire ou le prix de l’option est trop faible.

À la fin de la saison, l’obligation est automatiquement levée. Les options
d’achat sont proposées dans un écran dédié : le joueur coche ceux qu’il veut
conserver, les autres retournent dans leur club.

### Options d’achat en fin de saison

Quand la saison se termine, un écran « Options d’achat » liste les joueurs
prêtés avec option. Le joueur peut cocher ceux qu’il conserve. Le budget et la
limite d’effectif sont affichés. Les obligations sont automatiques.

### Transferts entre clubs IA

À l’ouverture du marché, les clubs IA peuvent acheter des joueurs aux autres
clubs IA :

- budget propre à chaque club ;
- maximum 10 transferts par fenêtre ;
- le club vendeur doit conserver au moins 18 joueurs ;
- le club acheteur ne dépasse pas 26 joueurs ;
- les joueurs achetés ne peuvent pas être revendus dans la même fenêtre ;
- le club utilisateur n’est jamais vendeur ni acheteur dans ces transferts.

### Agents libres

Les agents libres sont toujours disponibles et sans indemnité. Ils apparaissent
dans l’onglet « Agents libres ».

### Filtres

L’onglet Transferts propose maintenant :

- recherche par nom ;
- filtre par club ;
- poste ;
- âge ;
- note minimum ;
- potentiel minimum ;
- contrat ;
- nationalité ;
- tri par note, potentiel, prix, âge ou valeur.

### Scouting monde (45 622 joueurs)

L’écran Transferts contient un bouton **« Scouting monde »**. Il ouvre la base
FootLord complète sans la charger au démarrage :

- 45 622 joueurs ;
- 1 470 clubs ;
- 182 nationalités ;
- 90 ligues ;
- fichier compact de 2,7 Mo, chargé à la demande, une seule fois par session ;
- aucune ligne ajoutée à la sauvegarde tant que le joueur ne clique pas sur
  « Négocier ».

Filtres :

- nom, **insensible aux accents** (`mbappe` trouve `Mbappé`) ;
- note minimum ;
- poste ;
- ligue (liste des 90 ligues) ;
- nationalité (liste des 182 pays) ;
- pagination : 10 résultats sur mobile, 20 sur desktop.

La nationalité filtre désormais la **vraie nationalité du joueur**, pas le pays
de sa ligue. Un Brésilien de Liga est bien trouvé avec le filtre « Brésil ».

Quand un joueur est négocié :

- si son identifiant FootLord existe déjà dans la partie, EFM réutilise le
  joueur existant (aucun doublon) ;
- s’il est déjà dans l’effectif du joueur, un message le signale ;
- sinon, un joueur EFM est créé à la volée ;
- une entrée de marché ciblée est ajoutée pour la négociation.

Les performances, la mémoire et les tests de fiabilité sont détaillés dans
`docs/footlord-45k-architecture.md`.

### Offres entrantes

EFM conserve ses offres entrantes pour les joueurs du club. Elles sont
générées pendant le mercato, avec une date d’expiration, et les clubs
acheteurs doivent être d’un niveau cohérent.

Comme dans FootLord :

- une offre est créée **à la date où elle arrive**, jamais avec une date
  future ;
- le calendrier et la frise du home n’affichent que **OFFRE**, sans nom de
  joueur ni montant ;
- les détails (club, joueur, indemnité) sont dans l’onglet **Transferts**,
  au moment où le joueur ouvre l’offre ;
- une offre expire après **7 jours** (ou à la fermeture du mercato) ;
- à l’arrivée, une actualité générique signale l’offre sans la révéler.

### Statuts et génération

- **Aucun bouton « Vendre »** : la fiche joueur propose seulement
  *Liste des transferts*, *Liste des prêts* et *Bloquer les offres*.
- *Bloquer les offres* est exclusif avec les deux listes ; transfert et prêt
  peuvent être actifs ensemble.
- Un joueur listé pour un transfert reçoit surtout des offres d’achat ; un
  joueur listé pour un prêt reçoit des offres de prêt.
- Un joueur non listé peut recevoir une offre rare, sauf s’il est bloqué,
  prêté ou transféré depuis moins de 100 jours.
- Les offres de prêt contiennent la part du salaire, le type de prêt et le
  prix de l’option. À la fin de la saison, le joueur revient sauf si l’option
  ou l’obligation est levée.
- Un joueur prêté sortant quitte l’effectif et son salaire est partagé avec
  le club acheteur.
- Un prêt entrant se négocie aussi : **part du salaire** et **prix de
  l’option**. Le club peut accepter, augmenter ou refuser, avec la même
  tension que pour un transfert.

### Fiche joueur : informations affichées

La fiche reprend les informations FootLord avec cinq onglets :

- **Général** : valeur, salaire, contrat, forme, moral, condition,
  situation et profil ;
- **Attributs** : Défense, Passe, Tir, Vitesse, Physique, Mental,
  Régularité, Gardien ; rôles 0–10 et note réelle par poste ;
- **Stats** : saison en cours, historique des saisons et total carrière ;
- **Contrat** : fin de contrat, salaire actuel et bouton de renouvellement ;
- **Marché** : prix demandé, statut (disponible / liste des transferts /
  liste des prêts / offres bloquées), interrupteurs et offre.

L’en-tête reste toujours visible : numéro, poste, nom, âge, nationalité,
taille, poids, pied, contrat, salaire, note et potentiel.

### Tous les joueurs, quel que soit le championnat

Le marché s’ouvre désormais sur **Tous les joueurs** (45 622 profils
FootLord), pas seulement sur le pays du club choisi. Un club africain voit
donc les joueurs européens, sud-américains ou asiatiques, et peut les acheter
si son budget et sa masse salariale le permettent. L’onglet **Mon pays** reste
disponible pour le marché domestique.

Un joueur du marché mondial est ajouté à la partie au moment où l’offre est
ouverte, puis rejoint l’effectif si le transfert est accepté.

### Cadence des offres IA

La cadence est maintenant **quotidienne**, comme FootLord :

- **20 % par jour** pour chaque joueur sur la liste des transferts ;
- **20 % par jour** pour chaque joueur sur la liste des prêts ;
- probabilité faible pour les joueurs non listés : `1 / (effectif × 3,5)` ;
- aucune offre pour les joueurs bloqués, prêtés ou transférés depuis moins
  de 100 jours ;
- maximum 12 offres en attente ;
- chaque offre est datée du jour courant et expire après 7 jours.

Quand le joueur avance de plusieurs semaines, chaque jour traversé est
simulé, pas seulement le jour d’arrivée.

### Jauge de tension

L’écran de négociation affiche une jauge de tension :

- verte : discussion calme ;
- orange : le club commence à perdre patience ;
- rouge : risque de rupture.

La tension monte après un refus ou une mauvaise contre-offre. Elle est
également utilisée pour les négociations de prêt.

### Rôle promis

Lors d’une offre d’achat ou d’une signature d’agent libre, le manager choisit
le rôle promis :

- Cadre indispensable ;
- Titulaire ;
- Rotation ;
- Remplaçant ;
- Espoir.

Un joueur trop fort pour le rôle promis peut refuser ou exiger un salaire
plus élevé. Le rôle est enregistré sur le joueur après signature.

### Prêts entre clubs IA

Les clubs IA effectuent aussi des prêts entre eux pendant le mercato :
jeunes joueurs, part de salaire et retour en fin de saison. Ces prêts
n’apparaissent pas dans l’effectif du joueur mais renouvellent les effectifs
et les compositions IA.

### Contrats et renouvellements

La fiche joueur contient un bloc **Contrat** :

- date de fin de contrat ;
- salaire actuel ;
- bouton **Renouveler le contrat**.

La négociation reprend les principes FootLord :

- salaire hebdomadaire ;
- durée de 1 à 5 ans ;
- prime à la signature ;
- rôle promis ;
- refus si le salaire est trop bas ;
- contre-offre si le joueur réclame davantage ;
- refus si le rôle promis est trop faible ;
- commission d’agent de 3 % du salaire annuel.

Le contrat renouvelé est enregistré, le rôle promis est conservé et le moral
du joueur augmente. Les joueurs non renouvelés restent couverts par la règle
de renouvellement automatique du club, avec un risque de départ libre.

## 9. Tests avant implémentation

Trois modèles ont été testés sur plusieurs milliers de négociations.

### Négociation sans suivre les contre-offres

| Stratégie | EFM | FootLord | Hybride |
|---|---:|---:|---:|
| Patient 65→100 | 100 % | 1,9 % | 100 % |
| Fair 95 | 100 % | 65,3 % | 34,4 % |
| Fair 99 | 100 % | 100 % | 100 % |
| Réaliste 90→100 | 100 % | 74,7 % | 100 % |
| Lowball 70 ×5 | 0 % | 1,9 % | 0 % |

Conclusion : le modèle FootLord est **très punitif** si on commence bas. Il
force pratiquement à offrir 99 % du prix. Ce n’est pas agréable pour EFM.

### Négociation en suivant les contre-offres

| Départ | EFM | FootLord | Hybride |
|---|---:|---:|---:|
| 60 % | 0 % | 100 % (97,3 % du prix) | 100 % (100 % du prix) |
| 70 % | 0 % | 100 % (97,6 % du prix) | 100 % (100 % du prix) |
| 80 % | 100 % (100 % du prix) | 100 % (92,3 % du prix) | 100 % (100 % du prix) |
| 90 % | 100 % (100 % du prix) | 100 % (92,5 % du prix) | 100 % (100 % du prix) |
| 95 % | 100 % (95 % du prix) | 100 % (96,2 % du prix) | 100 % (100 % du prix) |

Conclusion : quand le joueur accepte les contre-offres, FootLord donne parfois
**7 à 8 % de remise**, mais au prix d’un risque de blocage. EFM est plus simple
et plus prévisible. La jauge de tension n’apporte pas assez de bénéfice pour
le risque de frustration.

### Fréquence des offres reçues

Sur une fenêtre de 60 jours, avec un effectif de 25 joueurs :

| Modèle | Offres reçues |
|---|---:|
| EFM avant | 3 en moyenne |
| FootLord | 18 en moyenne |
| Hebdomadaire proposé | 7,8 en moyenne |

Conclusion : EFM était **trop calme**. Une offre tous les 5 jours, avec 65 % de
chance et un maximum de 5 offres en attente, donne 3 à 6 offres réelles sur
60 jours. C’est plus vivant sans noyer le joueur.

### Clauses de prêt

Test sur 20 000 dossiers de prêt :

| Stratégie | Accords | Apport | Coût futur | Coût total |
|---|---:|---:|---:|---:|
| Prêt simple | 39,7 % | 0,30 M€ | 0,00 M€ | 0,30 M€ |
| Option | 69,9 % | 0,31 M€ | 1,55 M€ | 1,87 M€ |
| Obligation | 100 % | 0,38 M€ | 9,00 M€ | 9,38 M€ |
| Intelligente | 100 % | 0,33 M€ | 3,80 M€ | 4,13 M€ |

Conclusion : les clauses permettent de recruter des joueurs autrement
inaccessibles, avec un coût futur maîtrisé. L’option est le meilleur compromis.

### Transferts entre clubs IA

Simulation de 300 ligues sur 8 saisons :

| Modèle | Transferts / saison | Écart-type des forces | Écart top-bas |
|---|---:|---:|---:|
| Sans transferts IA | 0 | 5,89 | 22,52 |
| Avec transferts IA | 19,9 | 5,62 | 21,35 |

Conclusion : des transferts IA modérés ne déséquilibrent pas la ligue. Ils
réduisent même légèrement l’écart entre le haut et le bas.

### Décision

- On ne copie pas la jauge de tension FootLord : trop punitive.
- On garde les contre-offres simples d’EFM.
- On ajoute une **cadence d’offres IA** pendant le mercato.
- On ajoute les **clauses de prêt** : simple, option, obligation.
- On ajoute des **transferts entre clubs IA**, limités et budgétés.

## 10. Différences avec FootLord

| Point | FootLord | EFM |
|---|---|---|
| Base | 45 622 joueurs, 1 475 clubs, 84 ligues | 45 622 joueurs, 1 493 clubs, 91 ligues (effectifs à la demande) |
| Portée | Monde entier | 66 pays jouables + monde entier via le scouting |
| Prix | Valeur FootLord | Valeur EFM (budgets plus petits) |
| Salaire | Formule FootLord | Formule EFM |
| Tension | Jauge complète | Négociation simple |
| Contrat | Rôle, clause, prime | Salaire, durée, prime |
| Prêts | Option/obligation | Prêt simple |
| IA | Transferts CPU complets | Offres entrantes + marché |

## 11. Pourquoi ne pas importer les 45 622 joueurs dans une partie

EFM sauvegarde tous les joueurs dans `localStorage`. Charger 45 622 joueurs
ferait :

- une sauvegarde de plusieurs dizaines de Mo ;
- un temps de simulation beaucoup plus long ;
- des clubs hors championnat sans calendrier.

On garde donc la base réelle **des clubs EFM**, et le marché pioche dedans.

## 12. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | `generateMarket`, disponibilité, prix d’importance, prêts, offres IA |
| `js/ui.js` | filtres nom/club, badge « Listé », affichage |
| `js/data-footlord-players.js` | base réelle |
| `docs/footlord-player-import.md` | import et nettoyage |
| `tests/market-sim.mjs` | test des modèles de négociation |
| `tests/market-negotiation-sim.mjs` | test avec suivi des contre-offres |
| `tests/ai-offers-sim.mjs` | test de la fréquence des offres |
| `tests/loan-sim.mjs` | test des clauses de prêt |
| `tests/ai-transfers-sim.mjs` | test des transferts entre clubs IA |

## 13. Limites

- Le marché ne couvre que le pays de la carrière.
- Les valeurs/salaires sont ceux d’EFM, pas ceux de FootLord.
- La tension de négociation n'est pas encore une jauge complète.
- Les clubs IA ne font pas encore de prêts entre eux, seulement des transferts.
