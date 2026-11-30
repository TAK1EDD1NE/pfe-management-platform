# Sprint 1 — Socle, authentification et sujets

**Période :** 17 → 30 novembre 2026
**Objectif de sprint :** disposer d'une application déployable avec base de données,
authentification par rôle et boucle complète de proposition / validation des sujets.

## Engagement de sprint

| Story | Tâche technique | Rôle | Est. | État |
|---|---|---|---|---|
| US-01 | Scaffold Next.js, Tailwind, shadcn/ui, scripts npm | Dev 1 | 3 | Terminé |
| US-01 | Schéma Drizzle complet (15 tables) + migration générée | Dev 2 | 5 | Terminé |
| US-01 | Connexion double moteur PostgreSQL / PGlite et migrations automatiques | Dev 2 | 3 | Terminé |
| US-01 | Sessions iron-session, hachage bcrypt, limitation des tentatives | Dev 1 | 3 | Terminé |
| US-03 | Middleware de présence de session + gardes de rôle par page et action | Dev 1 | 2 | Terminé |
| US-02 | Jeu de données institutionnel (33 comptes, 12 sujets, candidatures de démonstration) | Dev 3 | 3 | Terminé |
| US-04 | Règles pures du cycle de vie des sujets + tests | Dev 2 | 3 | Terminé |
| US-04 | Service de création / modification d'un brouillon + audit | Dev 2 | 3 | Terminé |
| US-05 | Soumission d'un sujet, quota de 3 sujets ouverts, notification aux administrateurs | Dev 2 | 3 | Terminé |
| US-06 | File de validation administration, décision motivée, publication | Dev 1 | 5 | Terminé |
| US-07 | Écran de suivi enseignant avec commentaire et historique | Dev 1 | 2 | Terminé |
| US-08 | Filtres par statut, recherche plein texte, pagination | Dev 1 | 2 | Terminé |
| E7 | Journal d'audit + notifications en base | Dev 3 | 3 | Terminé |
| E8 | Shell institutionnel, navigation par rôle, libellés français | Dev 3 | 3 | Terminé |
| E8 | Pipeline CI (lint, types, tests, build, E2E) | Dev 2 | 3 | Terminé |
| E8 | Parcours E2E du sprint sur une base dédiée | Dev 1 | 2 | Terminé |

**Total engagé :** 48 points · **Livré :** 48 points.

## Definition of Done — vérification

- [x] Critères d'acceptation écrits et couverts par des tests
- [x] Tests unitaires (règles métier) et d'intégration (services) verts
- [x] Tests E2E des trois rôles verts sur un build de production
- [x] `lint`, `typecheck` et `build` verts
- [x] Audit et notifications écrits dans la même transaction que la mutation
- [x] Accès refusé vérifié pour un rôle non autorisé
- [x] Interface en français, états vides et messages d'erreur explicites
- [x] Fusion sur `main` avec pipeline vert

## Risques et décisions

- **PGlite sous Next.js** : le paquet doit être externalisé du bundle serveur
  (`serverExternalPackages`) sinon l'initialisation échoue au premier appel. Décision
  consignée dans l'ADR-001.
- **Cache Components** désactivé : l'application est intégralement dépendante de la
  requête (session + base) ; le rendu dynamique classique est le bon modèle.
- Le quota d'encadrement est vérifié **à la soumission**, pas à la création du
  brouillon : un enseignant peut préparer un sujet d'avance.
