# Import de la base joueurs FootLord dans Euro Foot Manager

## Ce qui a changé

La base de joueurs générée aléatoirement est remplacée par les **vraies
données du pack FootLord** pour les clubs qu’Euro Foot Manager connaît.

- Source : `Data Pack September 2026` de FootLord
- **360 clubs** couverts
- **8 965 joueurs réels**
- **19 clubs** restent en génération aléatoire :
  - 18 clubs de `pl2` (2e division polonaise) : ce championnat n’existe pas dans
    le pack FootLord ;
  - 1 club portugais (`SCU Torrenze`) absent du pack.
- Les 20 ligues d’EFM sont conservées, ainsi que les 379 clubs.

La base complète FootLord contient 45 622 joueurs et 1 475 clubs. Euro Foot
Manager ne peut pas charger 1 475 clubs d’un coup : on a donc importé les
joueurs des **379 clubs EFM**, pas les 1 475 clubs FootLord.

## Nettoyage effectué

Le pack FootLord brut contient des anomalies. Elles ont été corrigées :

- âges ramenés dans **16–40 ans** ;
- joueurs de moins de 14 ans ou de plus de 45 ans supprimés ;
- rôles inconnus (`P`) convertis en `MC` ;
- notes ramenées dans **40–95** ;
- effectifs ramenés à **25 joueurs maximum** ;
- minimum **2 gardiens, 5 défenseurs, 5 milieux, 3 attaquants** ;
- doublons de noms dans un même club supprimés ;
- contrats convertis en années (1–5) ;
- nationalités converties en codes à 2/3 lettres pour les drapeaux ;
- clubs avec un seul gardien complétés par un jeune gardien ;
- clubs avec seulement 4 milieux complétés par un jeune milieu.

Les clubs sans données FootLord gardent une génération aléatoire, mais ils sont
minoritaires (19 clubs sur 379).

## Correspondance des postes

| FootLord | EFM |
|---|---|
| GK | GK |
| CD | DC |
| LB | DG |
| RB | DD |
| CDM | MDF |
| CM | MC |
| CAM | MOC |
| LM | AG |
| RM | AD |
| LW | AG |
| RW | AD |
| ST | BU |

Les rôles secondaires sont conservés dans `altPos` pour l’affichage.

## Notes, valeurs et salaires

- La **note globale** vient de FootLord.
- Les **attributs détaillés** sont générés par EFM à partir de la note et du
  poste, car le pack FootLord ne stocke pas PAC/SHO/PAS/DEF/PHY/MEN/GKP.
- Le **potentiel** est estimé selon l’âge :
  - 18 ans ou moins : +9 à +18
  - 19–21 : +5 à +13
  - 22–24 : +2 à +7
  - 25–27 : +0 à +3
  - 28+ : 0
- La **valeur** et le **salaire** sont recalculés par l’économie d’EFM, pas par
  les valeurs FootLord. Sinon un joueur à 212 M€ casserait les budgets EFM
  (les clubs ont 6–51 M€).

> **Mise à jour** : `js/data-footlord-players.js` (9,4 Mo, 8 965 joueurs) n’est
> plus chargé au démarrage. Les effectifs viennent maintenant de la base
> compacte `js/data-footlord-all.js` (45 622 joueurs, 2,7 Mo), chargée à la
> demande et regroupée par équipe FootLord. Voir
> `docs/footlord-world-integration.md`.

## Pourquoi les anciennes parties ne changent pas

La sauvegarde EFM stocke les joueurs dans `localStorage`. Modifier la base de
données ne réécrit pas une sauvegarde existante.

**Pour voir la nouvelle base :** démarre une **nouvelle carrière**.

Si tu veux conserver une partie existante, il faudrait une migration qui
remplace les effectifs, mais elle ferait perdre les stats, la forme et les
contrats en cours. Ce n’est pas recommandé.

## Fichiers modifiés

| Fichier | Rôle |
|---|---|
| `js/data-footlord-all.js` | 45 622 joueurs réels, format compact (2,7 Mo) |
| `js/data-footlord-world.js` | 71 ligues, 1 114 clubs, mapping des clubs |
| `js/data.js` | effectifs à la demande depuis la base compacte |
| `js/engine.js` | auto-composition : priorité aux postes naturels |
| `js/ui.js` | scouting, démarrage de carrière, drapeaux |
| `index.html` | charge le monde et charge les joueurs à la demande |

## Régénérer la base

Les scripts de génération sont dans
`C:\Users\mouha\AppData\Local\Temp\opencode\footlord-re` :

- `build_all_players.js` : base compacte des 45 622 joueurs ;
- `build_footlord_world.js` : 71 ligues, 1 114 clubs, mapping EFM.

Ils lisent `datapack_aug2026.bin` et `efm_club_map2.json`.

## Limites

- 19 clubs restent générés (18 en `pl2`, 1 au Portugal).
- Les notes FootLord sont des notes globales ; les attributs EFM sont estimés.
- Les valeurs/salaires sont celles d’EFM, pas celles de FootLord.
- Le pack FootLord doit être mis à jour quand un nouveau pack sort.
- Les données FootLord restent la propriété de leurs auteurs ; usage personnel.
