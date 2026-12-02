# FootLord — arrivée et visibilité des offres

Reverse de `transfer_helper.gd`, `market_bench.gd` et
`messages_screen.gd`, vérifié en lançant FootLord sur le téléphone.

## 1. Ce que fait FootLord

Observation sur une partie au 30 août 2026 :

- les offres de transfert affichées dans la messagerie sont datées du
  **24 et 25 août** : elles conservent leur **date d'arrivée** ;
- l'offre la plus récente est affichée **en premier** ;
- une offre reste visible **après sa date d'arrivée** ;
- elle est retirée **7 jours après son arrivée**
  (`today - date > 7`) ou dès la fermeture du mercato
  (`_expire_stale_offers`) ;
- une offre n'est **jamais annoncée avant sa date** ;
- la simulation avance jour par jour : chaque offre est créée le jour
  où elle arrive, avec cette date.

## 2. Ce qui a été corrigé dans EFM

- La **date d'arrivée** d'une offre n'est plus remplacée par la date
  du jour lors du chargement.
- La validité est strictement de **7 jours après l'arrivée**, sans
  prolongation au rechargement, et s'arrête à la fermeture du mercato.
- Une offre datée de plus de 7 jours est automatiquement **expirée**.
- Une offre datée dans le futur reste **cachée** jusqu'à sa date.
- Les offres sont triées de la **plus récente à la plus ancienne**,
  comme dans FootLord.
- Le panneau « Offres reçues » affiche désormais
  **« Reçue le … · expire le … »**.
- Le calendrier et la messagerie n'affichent que les offres encore
  valides.

## 3. Fichiers

| Fichier | Rôle |
|---|---|
| `js/engine.js` | dates d'arrivée, expiration à 7 jours, calendrier |
| `js/ui.js` | tri des offres, affichage des dates |
| `docs/footlord-offer-timing.md` | ce document |
