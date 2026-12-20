# Rétrospective de sprint 3

**Date :** 24 décembre 2026 · Format : Start / Stop / Continue

## Ce qui a bien fonctionné

- Les règles de conflit ont été isolées dans une fonction pure et couvertes avant le
  service : les quatre types de conflit sont testés séparément.
- Le parcours E2E de bout en bout a validé la chaîne complète en 3 secondes après
  stabilisation.
- Le calcul DORA s'appuie sur les tags réels, sans valeur inventée.

## Ce qui a moins bien fonctionné

- Le premier test E2E de programmation sélectionnait implicitement le premier dossier
  disponible : il est devenu instable dès qu'un autre dossier complet est apparu. Le
  test sélectionne maintenant explicitement le dossier par son nom.
- Les libellés des listes de jury diffèrent (avec ou sans département) entre le
  président et les membres : source d'ambiguïté dans les tests.
- Le déploiement Vercel n'a pas pu être activé faute de jetons ; la chaîne est prête
  et documentée.

## À commencer

- Sélectionner explicitement toute entité dans un test, jamais par position.
- Harmoniser les libellés des listes déroulantes (une seule fonction de formatage).

## À arrêter

- Écrire un test qui dépend de l'ordre de la base ou d'un état laissé par un autre test.

## À continuer

- Un test par règle de conflit.
- Vérification manuelle du rapport téléchargé.
- Documentation du déploiement mise à jour à chaque changement d'infrastructure.

## Actions

| Action | Responsable | Échéance |
|---|---|---|
| Sélection explicite des dossiers dans les tests | Dev 1 | Fait (sprint 3) |
| Harmoniser les libellés jury/président | Dev 3 | Après le module |
| Activer le déploiement Vercel dès réception des jetons | Dev 1 | Livraison |
