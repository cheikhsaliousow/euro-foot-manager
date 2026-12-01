# Charger 45 622 joueurs sans casser le jeu

## 1. Le problème

EFM sauvegarde la carrière dans `localStorage` :

- sauvegarde actuelle : environ 2,8 Mo ;
- environ 2 500 à 2 900 joueurs chargés dans la partie ;
- 45 622 joueurs dans `state.players` représenteraient plusieurs dizaines
  de Mo ;
- `localStorage` est limité à quelques Mo selon le navigateur ;
- les sauvegardes, recherches et rendus deviendraient lents.

Le problème n’est donc pas la taille des données, c’est **où et quand** on les
charge.

## 2. Comment FootLord fait

FootLord n’a pas 45 000 joueurs dans un tableau JavaScript. Il utilise SQLite :

- table `players2` ;
- index sur les colonnes du marché ;
- requêtes paginées (`LIMIT`, `after_id`) ;
- une base « fixed » pour le datapack et une base temporaire pour la carrière ;
- écritures par lots de 500 à 1 000 lignes.

Index principaux :

```text
idx_players2_nation_value          (nation_id, temp_value DESC)
idx_players2_team_id               (team_id)
idx_players2_loan_team_id          (loan_team_id)
idx_players2_transfer_status_value (transfer_status, temp_value DESC)
idx_players2_loan_status_value     (loan_status, temp_value DESC)
idx_players2_role_value            (role, temp_value DESC)
idx_players2_team_retired          (team_id, retired)
```

Le marché ne lit que la page demandée : la base fait le travail, pas la
mémoire du jeu.

## 3. La solution retenue pour EFM : base compacte + index en mémoire

Le chemin mobile n’est pas IndexedDB. C’est un fichier compact de **2,7 Mo**
(`js/data-footlord-all.js`) chargé **à la demande**, puis décodé et indexé une
seule fois.

Pourquoi c’est fiable :

- rien n’est chargé au démarrage ;
- rien n’est ajouté à `state.players` ni à la sauvegarde ;
- le fichier est dans les assets de l’APK, donc disponible hors ligne ;
- le parsing et l’indexation se font une fois par session ;
- ensuite, chaque recherche est un simple parcours de tableau trié.

### Format compact

Le fichier contient deux dictionnaires et un tableau de tableaux :

```text
FOOTLORD_TEAMS   1 470 noms de clubs, une seule fois
FOOTLORD_LEAGUES  90 paires [code, nom]
FOOTLORD_ALL     45 622 lignes
```

Une ligne = un joueur :

```text
[id, nom, âge, nat, poste, note, index_club, index_ligue,
 contrat, taille, pied (0 = droit, 1 = gauche, 2 = ambidextre)]
```

Les noms de clubs et de ligues ne sont donc plus répétés 45 000 fois. Le
décodage reconstruit les objets utilisés par l’interface une seule fois, à
l’ouverture du scouting.

Champs calculés au chargement, jamais sauvegardés :

```text
_pn  nom complet du pays (français, via Intl.DisplayNames)
_sn  nom normalisé sans accents, pour la recherche
```

### Index construits en une passe

```text
byOvr      tous les joueurs, triés par note décroissante
byRole     par poste, déjà triés par note
byLeague   par code de ligue, déjà triés par note
byNation   par nationalité, déjà triés par note
leagues    90 ligues (code + nom) pour le sélecteur
nations    182 nationalités pour le sélecteur
```

Une seule passe sur `byOvr` remplit les trois maps : les listes sont déjà dans
le bon ordre, donc pas de tri supplémentaire par groupe.

### Recherche

```text
pool = byLeague[ligue] || byRole[poste] || byNation[pays] || byOvr
```

Puis :

- note minimale ;
- poste ;
- ligue ;
- nationalité ;
- nom, sans tenir compte des accents (`Mbappe` trouve `Mbappé`).

Le parcours s’arrête dès que la page est remplie. Un filtre sans résultat
parcourt au pire 45 622 lignes, ce qui reste très rapide.

### Pagination

- mobile : **10 résultats par page** ;
- desktop : **20 résultats par page** ;
- le bouton « Suivant » est calculé en cherchant un résultat de plus, donc il
  ne mène pas vers une page vide.

## 4. Mesures réelles

### TECNO KE5 — Android WebView, 800 × 360 CSS, DPR 2

| Mesure | Résultat |
|---|---:|
| Première ouverture du scouting | **1,94 s** |
| Réouverture (index en cache) | **188 ms** (p50), 246 ms max |
| 100 recherches visibles | **63,4 ms** en moyenne |
| p95 des recherches | **80,2 ms** |
| pire recherche | **92,6 ms** |
| Travail JS seul (modal caché) | **20,5 ms** en moyenne |
| Mémoire JS après GC | **18,2 Mo** + 1,5 Mo de stockage |
| Joueurs | **45 622** |
| Clubs | **1 470** |
| Nationalités | **182** |
| Ligues | **90** |

La première ouverture paie le chargement du fichier, le décodage et la
construction des index. C’est une fois par session. Ensuite, la réouverture et
les recherches sont immédiates à l’échelle d’un jeu de gestion.

### Desktop

| Mesure | Résultat |
|---|---:|
| Première ouverture | **0,58 s** |
| Réouverture | **23 ms** |
| 100 recherches | **13,5 ms** en moyenne |
| p95 | **16,2 ms** |

## 5. Ce qui est persisté

Quand le joueur clique sur « Négocier » :

1. EFM cherche d’abord un joueur existant avec le même identifiant FootLord
   (`...-fl-<id>`) ;
2. si le joueur existe déjà dans la partie, il est réutilisé : **aucun
   doublon** ;
3. s’il est déjà dans le club du joueur, un message l’indique ;
4. sinon, un joueur EFM est créé à la volée et ajouté à `state.players` ;
5. une entrée de marché ciblée est créée pour la négociation.

Résultat mesuré après signature de Kylian Mbappé sur mobile :

| Élément | Valeur |
|---|---:|
| Sauvegarde avant | 2 836 992 octets |
| Sauvegarde après | 2 838 359 octets |
| Augmentation | **+1,4 Ko** |
| Effectif | 24 → 25 |
| Budget | 49 M€ → 20,4 M€ |

La sauvegarde ne contient donc qu’un joueur et une entrée de marché, pas les
45 622 lignes.

### Monde complet : 91 ligues, 1 493 clubs

Le monde EFM contient maintenant les 20 ligues historiques plus 71 ligues
FootLord :

```text
91 ligues     66 pays     1 493 clubs
```

Les 71 nouvelles ligues ne pèsent que **0,22 Mo** : noms, pays, division,
stade, capacité, force et couleurs. Les effectifs ne sont pas chargés avec.

Quand une carrière démarre dans une de ces ligues :

1. la base compacte est chargée en arrière-plan dès l’étape « pays » ;
2. les 45 622 joueurs sont regroupés par équipe ;
3. seuls les clubs de la ligue active sont instanciés, avec un maximum de
   25 joueurs par club ;
4. les clubs historiques sont reliés à leur équipe FootLord (360 clubs) ; les
   19 clubs sans données gardent des joueurs générés.

Les groupes FootLord sont joués comme des championnats séparés :

```text
it3a / it3b / it3c    e3ga / e3gb
arg2a / arg2b         in2a / in2b
mls1a / mls1b
```

Résultat sur le téléphone :

| Mesure | Résultat |
|---|---:|
| Nouvelle carrière DZ1 | **0,87 s** après le clic |
| Mur choix du club → jeu | **1,4 s** |
| Effectif Olympique Akbou | **23 joueurs réels** |
| Sauvegarde DZ1 | **2,02 Mo** |
| Clubs | **1 493** |
| Pays | **66** |

Le détail du reverse engineering et de l’intégration est dans
`docs/footlord-world-integration.md`.

## 6. Fiabilité testée

| Cas | Résultat |
|---|---|
| Fichier de données absent | Carte « Base indisponible », pas de crash |
| Fichier restauré puis nouvelle tentative | Rechargement réussi, 45 622 joueurs |
| Deux négociations du même joueur | 1 seul joueur, 1 seule entrée de marché |
| Joueur déjà présent dans la partie | Réutilisé, aucun doublon |
| Joueur déjà dans l’effectif | Message, pas de transfert |
| Nom sans accent (`mbappe`, `vinicius`) | Trouve `Mbappé`, `Vinícius` |
| 100 recherches consécutives | Stable, pas de fuite visible |
| 20 ouvertures/fermetures | 188 ms p50, DOM stable |
| Rechargement de l’app après signature | Joueur et budget conservés |
| Ancienne carrière (joueurs fictifs) | Le scouting fonctionne, sans casser la save |
| Mise à jour de l’APK | HTML/CSS en `no-store`, JS et données versionnés : pas de code périmé |

## 7. Pourquoi pas IndexedDB sur mobile

Le prototype IndexedDB est conservé (`js/footlord-db.js`,
`tests/footlord-db.html`) et il fonctionne :

- 45 622 joueurs importés ;
- environ 10 s sur desktop avec le format compact ;
- environ 30 Mo de stockage ;
- requêtes indexées en 2 à 5 ms.

Mais sur le téléphone, l’import initial a été mesuré à **plus de 30 secondes**
(14 000 joueurs après 11 s), avec un stockage dupliqué. Ce n’est pas acceptable
pour une première ouverture.

Décision :

- **mémoire + index** = chemin mobile ;
- **IndexedDB** = prototype, outil de test, cache optionnel futur ;
- jamais d’import IndexedDB bloquant au démarrage.

## 8. Limites

- La première ouverture coûte environ 2 s sur le téléphone de test.
- Le fichier de 2,7 Mo augmente la taille de l’APK.
- Les index vivent en mémoire (~20 Mo au total avec le jeu).
- Les attributs détaillés sont générés à la volée lors de la signature.
- Une ancienne carrière garde ses joueurs fictifs ; les vrais joueurs arrivant
  par le scouting sont ajoutés proprement.

## 9. Fichiers

| Fichier | Rôle |
|---|---|
| `js/data-footlord-all.js` | 45 622 joueurs, format compact et dictionnaires (2,7 Mo) |
| `js/data-footlord-world.js` | 71 ligues + 1 114 clubs FootLord + mapping (0,22 Mo) |
| `js/ui.js` | scouting, index, filtres, pagination, négociation |
| `js/data.js` | fusion des ligues, effectifs à la demande, joueur EFM à la volée |
| `js/footlord-db.js` | prototype IndexedDB (optionnel) |
| `tests/footlord-db.html` | test d’import/recherche IndexedDB |
| `docs/footlord-market-system.md` | mécaniques du marché et du scouting |
| `docs/footlord-world-integration.md` | mondes, ligues, clubs et performances |
