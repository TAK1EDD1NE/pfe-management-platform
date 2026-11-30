# Definition of Done — PFE ESTIN

Cette définition s'applique à **toute** user story, y compris le code généré par
assistance IA. Une story n'est « terminée » que si les huit points sont vrais.

1. **Comportement spécifié** — la story a des critères d'acceptation écrits dans le
   backlog, et chaque critère est couvert par au moins un test.
2. **Tests** — test rouge d'abord pour les règles métier et les services ; tests
   unitaires et d'intégration verts en local et dans la CI.
3. **Code relu** — une revue par un autre membre (voir `code-reviews.md`), y compris
   pour le code généré par IA : relecture ligne à ligne, pas d'acceptation en bloc.
4. **Qualité statique** — `npm run lint`, `npm run typecheck` et `npm run build`
   passent sans erreur ni avertissement nouveau.
5. **Traçabilité** — toute action qui change l'état métier écrit une ligne dans
   `audit_logs` ; les décisions notifient l'utilisateur concerné.
6. **Accès** — la page ou l'action est protégée par le rôle attendu et testée avec
   au moins un rôle non autorisé (403 ou redirection).
7. **Interface** — libellés en français, états vides explicites, tableaux filtrables,
   messages d'erreur compréhensibles, aucun texte de remplissage.
8. **Intégration** — la story est fusionnée sur `main` par une branche dédiée et le
   pipeline CI est vert sur le commit de fusion.

## Critères supplémentaires par incrément

- **Document** : type MIME et taille validés côté serveur, accès contrôlé,
  historique de version conservé.
- **Soutenance** : conflits salle / jury / étudiant / encadrant vérifiés avant
  enregistrement, composition du jury contrôlée.
- **Export** : le fichier généré est ouvert et vérifié manuellement au moins une fois.
