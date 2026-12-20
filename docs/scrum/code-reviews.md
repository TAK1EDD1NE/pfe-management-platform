# Journal des revues de code

Chaque fusion sur `main` provient d'une branche dédiée et d'une relecture par un
autre membre. Le code généré par assistance IA est relu ligne à ligne comme le reste.

| Date | Branche / périmètre | Auteur | Relecteur | Résultat |
|---|---|---|---|---|
| 2026-11-17 | `chore/scaffold` — application Next.js, outils, configuration | Dev 1 | SM | Approuvé après ajout des scripts de test |
| 2026-11-17 | `feat/db-schema` — schéma Drizzle et migration | Dev 2 | Dev 3 | 2 remarques : index partiels sur les affectations, contrainte d'unicité du président du jury |
| 2026-11-21 | `feat/subject-domain` — machine à états et quota | Dev 2 | Dev 1 | Approuvé, tests jugés complets |
| 2026-11-21 | `feat/auth` — sessions, gardes, limitation de tentatives | Dev 1 | Dev 3 | Demande de test supplémentaire sur le compteur de tentatives |
| 2026-11-21 | `feat/subject-services` — services transactionnels, audit, notifications | Dev 2 | SM | Approuvé après correction du quota en resoumission |
| 2026-11-25 | `feat/admin-subjects` — file de validation | Dev 1 | Dev 2 | Approuvé, message d'erreur harmonisé en français |
| 2026-11-25 | `feat/teacher-subjects` — CRUD et soumission | Dev 3 | Dev 1 | Approuvé, formulaire découpé en composant réutilisable |
| 2026-11-25 | `feat/seed` — données de démonstration | Dev 3 | Dev 2 | Approuvé, idempotence vérifiée |
| 2026-11-30 | `test/e2e-sprint-1` — parcours Playwright | Dev 1 | SM | Approuvé après stabilisation des sélecteurs |
| 2026-11-30 | `ci/pipeline` — workflow GitHub Actions | Dev 2 | Dev 1 | Approuvé, cache npm activé |
| 2026-12-01 | `feat/application-domain` — règles de candidature | Dev 2 | Dev 3 | Approuvé, cas capacité couvert |
| 2026-12-01 | `feat/application-services` — candidature, décision, annulation | Dev 2 | Dev 1 | 1 remarque : refuser les autres candidatures dans la même transaction (corrigé) |
| 2026-12-03 | `feat/student-catalogue` — catalogue et fiche sujet | Dev 3 | Dev 2 | Approuvé, badges de statut harmonisés |
| 2026-12-03 | `feat/teacher-decisions` — page de candidatures et décision | Dev 1 | SM | Approuvé après ajout du filtre par sujet |
| 2026-12-05 | `feat/admin-assignments` — supervision et filtres | Dev 1 | Dev 2 | Approuvé, index sur `assignments.teacher_id` confirmé |
| 2026-12-05 | `feat/exports` — PDF et Excel | Dev 2 | Dev 3 | Approuvé, en-têtes et colonnes vérifiés par test |
| 2026-12-07 | `test/e2e-sprint-2` — parcours candidature/affectation/export | Dev 1 | SM | Approuvé après attente explicite des navigations |
| 2026-12-09 | `feat/document-domain` — règles de dépôt et de complétude | Dev 2 | Dev 3 | Approuvé, cas version couvert |
| 2026-12-09 | `feat/storage` — adaptateur disque local et Vercel Blob | Dev 1 | Dev 2 | Approuvé, contrôle de clé et nettoyage sur échec |
| 2026-12-11 | `feat/document-services` — dépôt, versions, notifications | Dev 2 | Dev 1 | 1 remarque : transaction et suppression du fichier en cas d'échec (corrigé) |
| 2026-12-11 | `feat/document-routes` — upload et download authentifiés | Dev 1 | SM | Approuvé, en-têtes de téléchargement vérifiés |
| 2026-12-13 | `feat/teacher-dossier` — dossier étudiant et autorisation | Dev 3 | Dev 2 | Approuvé, checklist partagée |
| 2026-12-13 | `feat/admin-dossiers` — suivi des dossiers complets | Dev 1 | Dev 3 | Approuvé après ajout des compteurs |
| 2026-12-14 | `test/e2e-sprint-2-documents` — dépôt, complétude, téléchargement | Dev 2 | SM | Approuvé après correction du sélecteur de soumission |
| 2026-12-15 | `feat/defense-domain` — créneaux, jury et conflits | Dev 2 | Dev 3 | Approuvé, quatre types de conflit couverts |
| 2026-12-15 | `feat/defense-services` — programmation et notifications | Dev 2 | Dev 1 | 1 remarque : vérifier la complétude avant insertion (corrigé) |
| 2026-12-18 | `feat/defense-ui` — formulaire et liste des soutenances | Dev 1 | SM | Approuvé, messages de conflit explicites |
| 2026-12-18 | `feat/defense-report` — dépôt et téléchargement du rapport | Dev 1 | Dev 2 | Approuvé, contrôle président/administration testé |
| 2026-12-20 | `feat/dashboard-defenses` — indicateurs et dossiers prêts | Dev 3 | Dev 2 | Approuvé, compteurs vérifiés |
| 2026-12-20 | `feat/dora` — script de calcul des métriques | Dev 2 | Dev 1 | Approuvé, aucune valeur estimée |
| 2026-12-23 | `test/e2e-sprint-3` — programmation → rapport → étudiant | Dev 1 | SM | Approuvé après sélection explicite du dossier |
| 2026-12-23 | `ci/deploy` — job de déploiement et note de reconstruction | Dev 2 | Dev 3 | Approuvé, secrets absents gérés sans échec |

## Règles de revue

1. Le relecteur vérifie d'abord les tests : un comportement non testé est refusé.
2. Toute décision métier doit être justifiée par un test ou un document de référence.
3. Les requêtes SQL sont relues pour les index et les contraintes, pas seulement la
   syntaxe.
4. Une revue terminée laisse une trace dans ce journal (date, périmètre, relecteur).
