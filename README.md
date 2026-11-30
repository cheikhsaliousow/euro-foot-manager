# Euro Foot Manager

Jeu de gestion de football dans le navigateur, construit sur l’identité visuelle
d’**Euro Coach Manager** : même header dock, mêmes panneaux arrondis, palette
slate/ambre, police Inter et icônes Lucide. Les noms, clubs et écrans ont été
adaptés au football.

## Lancer le jeu

Double-cliquez sur **`lancer.bat`** (Windows) : un petit serveur local démarre et
le navigateur s’ouvre sur `http://localhost:4351/`.

Ou en ligne de commande :

```powershell
cd C:\Users\mouha\Downloads\euro-foot-manager
node serve.mjs
```

`index.html` peut aussi être ouvert directement, mais le serveur local est
recommandé pour une sauvegarde fiable.

## Ce que contient le jeu

- **Base réelle FootLord** : 8 965 joueurs pour les 360 clubs couverts par le
  pack (les 18 clubs de `pl2` et 1 club portugais restent générés faute de
  données), avec noms, âges, postes, notes, valeurs, salaires, contrats, forme,
  moral et condition.
- **Création de carrière en 3 étapes** : manager, club, objectif du président.
- **Tableau de bord** : prochain match, classement, budget, moral, confiance du
  conseil, derniers résultats, actualités.
- **Effectif** : filtres par secteur, fiche joueur détaillée, vente.
- **Tactique** : 4 systèmes (4-3-3, 4-4-2, 4-2-3-1, 3-5-2), onze sur le terrain,
  choix joueur par joueur, composition automatique, consignes (défensif /
  équilibré / offensif).
- **Matchs** : calendrier aller-retour de 22 journées, match animé minute par
  minute avec buts, passeurs, cartons et blessures, simulation des autres
  rencontres, classement mis à jour.
- **Transferts** : marché dynamique de 300 à 420 joueurs, filtres nom/club/
  poste/âge/note, prêts avec option ou obligation d’achat, agents libres,
  achats et ventes, transferts entre clubs IA, budget et limite d’effectif.
- **Finances** : billetterie, sponsors, salaires, frais, compte de résultat.
- **Entraînement** : 5 axes, 3 intensités, une séance par journée.
- **Club** : infrastructures améliorables (stade, centre d’entraînement, centre
  de formation), objectif, palmarès.
- **Sauvegarde automatique** dans le navigateur + export JSON.
- **Responsive** : dock horizontal sur ordinateur, barre de navigation basse sur
  mobile.

## Structure

```text
euro-foot-manager/
├─ index.html
├─ lancer.bat
├─ serve.mjs
├─ css/game.css
├─ js/data.js      clubs, noms, génération des joueurs, formations
├─ js/engine.js    état, calendrier, simulation, transferts, finances
├─ js/ui.js        rendu des écrans, modales, match animé
├─ js/main.js      amorçage et splash
└─ assets/         Tailwind, Lucide, police Inter, favicon
```

Les clubs et joueurs proviennent du pack FootLord importé pour cette version.
Aucune donnée n’est envoyée sur Internet : la partie reste dans le
`localStorage` du navigateur.

Astuce : `index.html?demo=1` lance une démonstration immédiate avec
l’Olympique de Valmy.
