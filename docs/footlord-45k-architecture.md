# Charger 45 000 joueurs sans casser le jeu

## 1. Le problème d’EFM aujourd’hui

EFM sauvegarde **tous les joueurs dans `localStorage`** :

- sauvegarde actuelle : environ 2,6 Mo ;
- environ 2 500 joueurs chargés en mémoire ;
- 45 622 joueurs représenteraient **plusieurs dizaines de Mo** ;
- `localStorage` est limité à quelques Mo selon le navigateur ;
- charger 45 000 objets dans le tableau `state.players` ralentirait les
  sauvegardes, les recherches et le rendu.

Ce n’est donc pas un problème de données : c’est un problème de **stockage et
de chargement**.

## 2. Comment FootLord fait

FootLord n’utilise pas un gros JSON chargé en mémoire. Il utilise **SQLite**,
avec :

- une table `players2` ;
- des colonnes indexées ;
- des requêtes paginées (`LIMIT`, `after_id`) ;
- une base « fixed » pour le datapack et une base « temporaire » pour la
  carrière ;
- des écritures par lots de 500 à 1 000 lignes ;
- des index sur les colonnes utilisées par le marché.

Index présents dans FootLord :

```text
idx_players2_nation_value       (nation_id, temp_value DESC)
idx_players2_team_id            (team_id)
idx_players2_loan_team_id       (loan_team_id)
idx_players2_transfer_status_value (transfer_status, temp_value DESC)
idx_players2_loan_status_value  (loan_status, temp_value DESC)
idx_players2_role_value         (role, temp_value DESC)
idx_players2_team_retired       (team_id, retired)
```

Le marché ne charge pas 45 000 joueurs : il fait une requête filtrée et ne
récupère que la page demandée.

## 3. La solution pour EFM : IndexedDB

`localStorage` est un simple dictionnaire clé/valeur, sans index, sans requête,
et avec un quota faible.

**IndexedDB** est la base de données native du navigateur :

- quota de stockage beaucoup plus grand ;
- index ;
- curseurs ;
- requêtes asynchrones ;
- persistance après fermeture ;
- disponible dans Android WebView.

Le prototype est dans :

- `js/footlord-db.js` ;
- `js/data-footlord-all.js` ;
- `tests/footlord-db.html`.

### Structure

Base : `efm-footlord`

Table : `players`

Champs :

```text
id, n (nom), s (nom de famille), sl (nom de famille minuscule),
a (âge), nat, p (poste), o (note), t (club), tid,
l (ligue), lg, nation, c (contrat), h, f
```

Index :

```text
overall      (o)
role_ovr     (p, o)
league_ovr   (lg, o)
nation_ovr   (nation, o)
surname      (sl)
name         (nl)
```

### Import

Les 45 622 joueurs sont importés par lots de 1 000 dans une transaction
IndexedDB.

Résultat mesuré :

| Mesure | Résultat |
|---|---:|
| Joueurs importés | **45 622** |
| Temps d’import | **7 à 8 secondes** |
| Stockage IndexedDB | **32,6 Mo** |
| Quota navigateur | **1,3 Go** |
| Requête note ≥ 85 | **4,1 ms** |
| Requête Liga + BU ≥ 80 | **3,7 ms** |
| Recherche « Mbappé » | **2,0 ms** |
| Requête Brésil ≥ 75 | **4,5 ms** |

Le jeu ne charge donc que la page demandée, pas les 45 000 joueurs.

## 4. Pourquoi ça ne bloque pas le jeu

- L’import se fait **une seule fois**.
- Les requêtes sont **asynchrones** : l’interface peut afficher un spinner.
- Seuls les résultats de la page sont convertis en objets EFM.
- La sauvegarde de carrière ne contient pas les 45 000 joueurs : elle contient
  l’état de la partie.
- La base IndexedDB peut être versionnée et reconstruite si le datapack change.

## 5. Ce qu’il reste à faire pour l’intégrer au jeu

1. Charger `data-footlord-all.js` au démarrage.
2. Importer dans IndexedDB si la base est vide.
3. Ajouter un écran « Scouting monde » :
   - note minimum ;
   - poste ;
   - ligue ;
   - nationalité ;
   - nom ;
   - pagination.
4. Quand un joueur est choisi :
   - créer un objet joueur EFM à la volée ;
   - créer une entrée de marché ;
   - ouvrir la négociation.
5. Ne jamais mettre les 45 000 joueurs dans `state.players`.

## 6. Différence avec FootLord

| Point | FootLord | EFM prototype |
|---|---|---|
| Stockage | SQLite | IndexedDB |
| Requêtes | SQL indexé | IndexedDB indexé |
| Chargement | paginé | paginé |
| Sauvegarde | base fixe + temporaire | IndexedDB + `localStorage` |
| Plateforme | Android natif | navigateur + WebView |

Le principe est le même : **base indexée + requêtes paginées + cache de page**.
On ne copie pas SQLite dans le navigateur, on utilise l’équivalent natif :
IndexedDB.

## 7. Limites

- L’import initial prend 7 à 8 secondes.
- IndexedDB peut être vidé par le navigateur si le stockage est très bas.
- Il faut versionner la base quand le datapack change.
- Les 45 000 joueurs ne sont pas encore branchés au marché du jeu.
- Les attributs détaillés restent générés à la volée.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `js/data-footlord-all.js` | 45 622 joueurs compactés |
| `js/footlord-db.js` | wrapper IndexedDB |
| `tests/footlord-db.html` | page de test import/recherche |
| `docs/footlord-45k-architecture.md` | ce document |
