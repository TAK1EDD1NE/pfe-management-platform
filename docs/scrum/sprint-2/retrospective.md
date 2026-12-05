# Rétrospective de sprint 2

**Date :** 7 décembre 2026 · Format : Start / Stop / Continue

## Ce qui a bien fonctionné

- Les règles de candidature ont été écrites en fonctions pures avant les services :
  les cas « complet », « déjà affecté » et « doublon » ont été couverts en quelques
  minutes.
- L'acceptation d'une candidature est une seule transaction : affectation, refus des
  autres candidatures, audit et notification.
- L'export réutilise la requête de l'écran, ce qui a évité une divergence de filtres
  repérée en revue.

## Ce qui a moins bien fonctionné

- Deux parcours E2E ont échoué à cause d'une navigation déclenchée avant la fin de
  l'action de connexion : les tests doivent attendre l'URL cible après chaque
  connexion.
- La page de candidatures enseignantes affichait toutes les candidatures sans filtre
  par défaut : la liste est devenue longue dès la démonstration.
- Les formulaires de décision inline prennent de la place ; une vue dédiée sera
  étudiée si le volume augmente.

## À commencer

- Attendre explicitement la navigation après toute action de connexion dans les tests.
- Ajouter un filtre par sujet dès la première version d'une liste de candidatures.

## À arrêter

- Écrire des tests E2E qui enchaînent deux navigations sans assertion intermédiaire.
- Laisser des `data-testid` dans le code sans convention : préfixe `application-`,
  `subject-`, etc.

## À continuer

- Transactions uniques pour toute décision métier.
- Vérification manuelle des exports après génération.
- Revue croisée des requêtes SQL (jointures et index).

## Actions

| Action | Responsable | Échéance |
|---|---|---|
| Ajouter le filtre par sujet dans la page de candidatures | Dev 3 | Fait (sprint 2) |
| Stabiliser les tests E2E avec attente d'URL | Dev 1 | Fait (sprint 2) |
| Étudier une vue de décision dédiée si le volume dépasse 20 candidatures | Dev 2 | Sprint 2 |
