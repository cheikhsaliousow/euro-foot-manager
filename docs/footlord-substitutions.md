# FootLord — remplacements automatiques

Reverse de `match_engine.gd` (`_define_subs_time`,
`_make_auto_subs_fast`) et du rythme de remplacements.

## 1. Fonctionnement FootLord

- Le plan de remplacements est défini **à la mi-temps**, en fonction
  du score.
- Trois rythmes :
  - **tôt** (style 0) : premières entrées vers 46–65 ;
  - **normal** (style 1) : vers 60–85 ;
  - **tardif** (style 2) : vers 75–89 ;
  - **jamais** (style 3) : aucun remplacement.
- En **gagnant**, le plan est `[f, s, s, t, t]` : un remplacement
  précoce, puis deux groupes de deux.
- En **nul ou en défaite**, le plan est `[f, f, s, s, t]`.
- Chaque remplacement est appliqué **à sa minute réelle** : la
  simulation vérifie le plan à chaque minute.
- Cinq remplacements maximum, par poste et en sortant les joueurs les
  plus fatigués.

## 2. Ce qui était faux dans EFM

EFM ne vérifiait le plan qu'à la **70e minute**. Tous les
remplacements prévus avant 70 étaient donc exécutés d'un coup à la 70e,
ce qui donnait plusieurs changements simultanés.

De plus, EFM utilisait toujours `[f, f, s, s, t]`, même en gagnant.

## 3. Corrections

- Le plan est créé **à la mi-temps** avec le score du moment.
- `tryAutoSubs` est vérifié **à chaque minute**.
- En gagnant : `[f, s, s, t, t]`, comme FootLord.
- En nul/défaite : `[f, f, s, s, t]`.
- `renderLineups` n'est appelé que lorsqu'un remplacement a réellement
  eu lieu, pour ne pas ralentir le direct.

## 4. Vérification

Match de test gagné 2-0 à la mi-temps, rythme « tôt » :

- 64' : Ollie Walker remplace Mason Smith ;
- 78' : deux remplacements ;
- 82' : deux remplacements.

Aucun groupe de remplacements à la 70e.

## 5. Fichiers

| Fichier | Rôle |
|---|---|
| `js/ui.js` | plan à la mi-temps, contrôle chaque minute |
| `docs/footlord-substitutions.md` | ce document |
