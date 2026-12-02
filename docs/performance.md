# Performances — fluidité des boutons

## Problème constaté

Chaque clic appelait une sauvegarde **synchrone** de toute la partie.
Mesure sur une sauvegarde de 2,9 Mo :

- `JSON.stringify` : environ **193 ms** ;
- écriture `localStorage` : environ **77 ms** ;
- soit près de **270 ms de blocage** par clic.

S'y ajoutaient un rendu complet de la page et la régénération des
icônes.

## Corrections

- **Sauvegarde regroupée** : l'action est immédiate, l'écriture part
  700 ms après la dernière action. Les clics rapides ne déclenchent
  qu'une seule écriture.
- **Flush forcé** à la fermeture ou au passage en arrière-plan
  (`pagehide`, `beforeunload`, `visibilitychange`) pour ne rien perdre.
- **Avant-match** : les changements de style, d'état d'esprit, de tirs,
  de remplacements et de système mettent à jour les boutons **sur
  place**, sans reconstruire la page ni relancer Lucide.
- **Préchargement des couleurs** : les classes de couleur des panneaux
  sont générées dès l'ouverture, pour éviter un ralentissement au
  premier clic.
- La page sous-jacente n'est plus reconstruite quand on modifie une
  tactique depuis l'avant-match.

## Résultat mesuré (navigateur)

- premier clic de style : ~33 ms ;
- clics suivants : **2 à 10 ms** ;
- état d'esprit : ~3 ms ;
- système : ~4 ms.

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | sauvegarde différée et flush |
| `js/ui.js` | mises à jour sur place, flush, préchargement |
| `docs/performance.md` | ce document |
