# Rétrospective de sprint 1

**Date :** 30 novembre 2026 · Format : Start / Stop / Continue

## Ce qui a bien fonctionné

- Le découpage règle métier pure → service transactionnel → action serveur a rendu
  les tests rapides et lisibles.
- La base embarquée PGlite a supprimé toute installation de PostgreSQL pour les tests
  et la CI.
- Les parcours E2E ont détecté deux régressions réelles avant la revue (mauvaise
  redirection après connexion, sélecteur de formulaire instable).

## Ce qui a moins bien fonctionné

- Le premier build a échoué à cause du paquet PGlite embarqué dans le bundle serveur ;
  la cause n'était pas visible dans le message d'erreur.
- Les captures de formulaire perdaient les valeurs saisies en cas d'erreur de
  validation : l'utilisateur devait tout retaper.
- Estimations trop optimistes sur le schéma de données (5 points consommés en 7).

## À commencer

- Écrire l'ADR dès qu'une décision technique non évidente est prise, pas après.
- Prévoir un état de formulaire persistant (retour des valeurs saisies) dans les
  formulaires longs.
- Revoir les estimations du schéma avec une marge de 30 %.

## À arrêter

- Corriger directement sur `main` : toute modification passe par une branche.
- Laisser des messages de commit génériques (« fix », « update »).

## À continuer

- Tests rouges avant le code pour les règles métier.
- Revue croisée systématique, y compris sur le code assisté par IA.
- Démonstration sur un build de production, pas uniquement en développement.

## Actions

| Action | Responsable | Échéance |
|---|---|---|
| Ajouter la persistance des valeurs de formulaire en cas d'erreur | Dev 1 | Sprint 2 |
| Rédiger l'ADR-001 (PGlite externalisé) et l'ADR-002 (moteur de base double) | Dev 2 | Sprint 2 |
| Découper les stories de schéma en tâches plus petites | PO | Sprint 2 |
