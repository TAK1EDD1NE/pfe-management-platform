# Rétrospective de sprint 2

**Date :** 14 décembre 2026 · Format : Start / Stop / Continue

## Ce qui a bien fonctionné

- Les règles de candidature ont été écrites en fonctions pures avant les services :
  les cas « complet », « déjà affecté » et « doublon » ont été couverts en quelques
  minutes.
- L'acceptation d'une candidature est une seule transaction : affectation, refus des
  autres candidatures, audit et notification.
- L'export réutilise la requête de l'écran, ce qui a évité une divergence de filtres
  repérée en revue.
- L'abstraction `Storage` a permis de tester les dépôts sans service externe, avec
  un disque temporaire.
- La complétude reposant sur les documents actifs a évité les faux « complets »
  après un remplacement.
- Le parcours E2E dépôt → document complet → téléchargement a couvert la chaîne
  entière en une seule story.

## Ce qui a moins bien fonctionné

- Deux parcours E2E ont échoué à cause d'une navigation déclenchée avant la fin de
  l'action de connexion : les tests doivent attendre l'URL cible après chaque
  connexion.
- La page de candidatures enseignantes affichait toutes les candidatures sans filtre
  par défaut : la liste est devenue longue dès la démonstration.
- Les formulaires de décision inline prennent de la place ; une vue dédiée sera
  étudiée si le volume augmente.
- Le formulaire d'upload a d'abord été câblé sur une action serveur : la limite de
  taille par défaut (1 Mo) refusait les PDF. La route handler a corrigé le problème
  et rend la limite explicite.
- Deux sélecteurs E2E étaient ambigus (le champ fichier est aussi un bouton) : il faut
  viser `button[type=submit]`.
- Le nettoyage du fichier stocké en cas d'échec base n'était pas testé au premier jet.

## À commencer

- Attendre explicitement la navigation après toute action de connexion dans les tests.
- Ajouter un filtre par sujet dès la première version d'une liste de candidatures.
- Écrire un test d'échec de transaction pour chaque écriture de fichier.
- Vérifier la limite de taille réelle de l'hébergeur avant de fixer une constante.

## À arrêter

- Écrire des tests E2E qui enchaînent deux navigations sans assertion intermédiaire.
- Laisser des `data-testid` dans le code sans convention : préfixe `application-`,
  `subject-`, etc.
- Utiliser `getByRole("button")` sans nom dans les formulaires contenant un champ
  fichier.

## À continuer

- Transactions uniques pour toute décision métier.
- Vérification manuelle des exports après génération.
- Revue croisée des requêtes SQL (jointures et index).
- Une seule interface de stockage, deux implémentations.
- Vérification manuelle du PDF téléchargé après chaque parcours.

## Actions

| Action | Responsable | Échéance |
|---|---|---|
| Ajouter le filtre par sujet dans la page de candidatures | Dev 3 | Fait (sprint 2) |
| Stabiliser les tests E2E avec attente d'URL | Dev 1 | Fait (sprint 2) |
| Étudier une vue de décision dédiée si le volume dépasse 20 candidatures | Dev 2 | Fait (sprint 2, formulaire inline conservé) |
| Tester le nettoyage du stockage sur échec | Dev 2 | Fait (sprint 2) |
| Documenter la limite Vercel dans le guide de déploiement | Dev 1 | Fait (sprint 2) |
| Préparer la programmation des soutenances | Dev 3 | Sprint 3 |
