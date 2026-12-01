# FootLord — écran de match mobile paysage

Reverse engineering de `screens/match_screen.gd` (Godot 4.5) et adaptation
d’EFM pour que le fil du match soit réellement visible sur téléphone.

## 1. Ce que fait FootLord en paysage

Le match n’est pas une simple modale avec en-tête, contenu et pied de page.
L’écran est découpé en quatre zones :

```text
┌─────────────────────────────────────────────────────────────┐
│ barre haute : compétition, score, minute, stade            │
├──────────┬──────────────────────────────────┬───────────────┤
│ rail     │ contenu de l’onglet              │ commandes     │
│ gauche   │ (fil, stats, compos)             │ à droite      │
│ 5 %      │ 90 %                             │ vertical      │
└──────────┴──────────────────────────────────┴───────────────┘
```

Détails extraits de `_build_ui()` :

- en paysage, le score est monté dans la **barre haute** de l’application
  (`_mount_bar_scoreboard`) et non dans le contenu ;
- les onglets sont dans un **rail vertical à gauche**
  (`LandscapeRail`) ;
- le contenu de l’onglet occupe environ **90 % de la largeur** ;
- les commandes (pause, vitesse, quitter) sont dans une **colonne à droite**
  (`_bottom`, `SIZE_SHRINK_END`, `SIZE_EXPAND_FILL`) et non dans un pied de
  page horizontal ;
- le fil du match est un `ScrollContainer` vertical plein cadre
  (`_events_scroll`), avec le dernier événement ajouté en haut.

Conséquence : sur un écran 800 × 360, le fil garde presque toute la hauteur
utile. Il ne partage pas sa hauteur avec un gros en-tête et un pied de page.

## 2. Problème dans EFM avant correction

Mesures réelles sur le téléphone, écran 800 × 360 :

| Élément | Hauteur |
|---|---:|
| Carte de match | 328 px |
| En-tête (score + onglets) | **193 px** |
| Corps | 70 px |
| Fil du match | **27 px** |
| Pied de page | 63 px |

Le fil était techniquement présent mais inutilisable : 27 px de haut, soit
moins d’une ligne. La carte était aussi centrée sur 680 px au lieu d’occuper
l’écran.

## 3. Correction EFM

### Structure HTML

Le contenu est maintenant :

```text
ml-head      barre haute compacte (compétition, score, possession)
ml-main
  ml-rail    onglets verticaux à gauche
  ml-body    fil / stats / compos / tactique
ml-footer    commandes verticales à droite
```

### CSS paysage

Nouvelle règle `@media (orientation: landscape) and (max-height: 520px)` :

```css
.modal-panel--match {
  inset: 0;
  width: 100vw;
  height: 100dvh;
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr) 118px;
  grid-template-rows: auto minmax(0, 1fr);
  border-radius: 0;
}
```

- en-tête : 66 px ;
- onglets : rail gauche de 86 px ;
- fil : colonne centrale, toute la hauteur restante ;
- commandes : rail droit de 118 px ;
- prise en compte des zones sûres (`env(safe-area-inset-*)`).

### Mesures après correction

Toujours sur 800 × 360 :

| Élément | Avant | Après |
|---|---:|---:|
| Carte | 680 × 328 | **800 × 360** |
| En-tête | 193 px | **66 px** |
| Corps | 70 px | **294 px** |
| Fil du match | 27 × 642 | **266 × 518** |
| Pied de page | 63 px | rail droit 294 px |

Le fil peut maintenant afficher plusieurs événements et défiler normalement.

## 4. Correctif complémentaire

`playMatch()` attendait le chargement du gros fichier de noms
(`data-footlord-all.js`, 2,7 Mo) avant de lancer le match. Sur un téléphone
lent, le coup d’envoi pouvait sembler bloqué.

Désormais :

- le match démarre immédiatement ;
- le fichier de noms continue à charger en arrière-plan ;
- les noms déjà générés restent utilisables pour la rencontre en cours.

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | structure HTML du direct, ouverture immédiate du match |
| `css/result.css` | grille paysage, rails, en-tête compact |
| `index.html` | version `?v=20261264` de `result.css` |
| `docs/footlord-match-mobile-layout.md` | ce document |
