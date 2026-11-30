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

Le marché n'est donc pas une liste inventée : c'est la base réelle, filtrée.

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

Le prix n'est pas la valeur marchande brute. C'est :

```
prix = valeur_marchande × importance_ask
```

`importance_ask` dépend :

- de l'écart entre le joueur et le niveau du club ;
- de l'âge ;
- du statut « sur la liste » (`× 0,8`) ;
- de la rivalité (`× 1,33`).

Exemple : un club faible qui possède une star demande beaucoup plus que la
valeur du joueur. C'est pour ça que Šeško valait 78 M€ dans le pack mais a coûté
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
- une option d'achat ;
- une obligation d'achat ;
- une indemnité de prêt.

Les jeunes et les remplaçants sont les cibles naturelles.

## 7. Les offres des clubs IA

Pendant le mercato, les clubs IA :

- analysent leurs besoins par rôle ;
- regardent la profondeur de l'effectif ;
- choisissent une cible ;
- paient 80–95 % du prix demandé ;
- utilisent le prêt pour les jeunes/remplaçants ;
- doivent avoir le budget pour les frais **et** un an de salaire.

Le joueur reçoit des offres pour ses propres joueurs, avec une date d'expiration.

## 8. Ce qui a été repris dans EFM

### Marché dynamique

`generateMarket()` ne fabrique plus 22 joueurs « vitrine » ni de faux joueurs
étrangers. Il construit le marché à partir de la **base réelle déjà chargée**
dans la partie :

- tous les clubs de la ligue active ;
- l'autre division du même pays ;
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

### Prix d'importance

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
- le club peut refuser si la part de salaire est trop faible.

### Agents libres

Les agents libres sont toujours disponibles et sans indemnité. Ils apparaissent
dans l'onglet « Agents libres ».

### Filtres

L'onglet Transferts propose maintenant :

- recherche par nom ;
- filtre par club ;
- poste ;
- âge ;
- note minimum ;
- potentiel minimum ;
- contrat ;
- nationalité ;
- tri par note, potentiel, prix, âge ou valeur.

### Offres entrantes

EFM conserve ses offres entrantes pour les joueurs du club. Elles sont
générées pendant le mercato, avec une date d'expiration, et les clubs
acheteurs doivent être d'un niveau cohérent.

## 9. Différences avec FootLord

| Point | FootLord | EFM |
|---|---|---|
| Base | 45 622 joueurs, 1 475 clubs | 8 965 joueurs, 360 clubs |
| Portée | Monde entier | Pays de la carrière |
| Prix | Valeur FootLord | Valeur EFM (budgets plus petits) |
| Salaire | Formule FootLord | Formule EFM |
| Tension | Jauge complète | Négociation simple |
| Contrat | Rôle, clause, prime | Salaire, durée, prime |
| Prêts | Option/obligation | Prêt simple |
| IA | Transferts CPU complets | Offres entrantes + marché |

## 10. Pourquoi ne pas importer les 45 622 joueurs dans une partie

EFM sauvegarde tous les joueurs dans `localStorage`. Charger 45 622 joueurs
ferait :

- une sauvegarde de plusieurs dizaines de Mo ;
- un temps de simulation beaucoup plus long ;
- des clubs hors championnat sans calendrier.

On garde donc la base réelle **des clubs EFM**, et le marché pioche dedans.

## 11. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | `generateMarket`, disponibilité, prix d'importance, prêts |
| `js/ui.js` | filtres nom/club, badge « Listé », affichage |
| `js/data-footlord-players.js` | base réelle |
| `docs/footlord-player-import.md` | import et nettoyage |

## 12. Limites

- Le marché ne couvre que le pays de la carrière.
- Les valeurs/salaires sont ceux d'EFM, pas ceux de FootLord.
- La tension de négociation n'est pas encore une jauge complète.
- Les prêts n'ont pas encore d'option/obligation d'achat.
- Les clubs IA ne font pas encore de transferts entre eux pendant la saison.
