# Sprint 2 — Candidatures, affectations et exports

**Période :** 1er → 7 décembre 2026
**Objectif de sprint :** boucler la chaîne « l'étudiant candidate → l'enseignant
affecte → l'administration supervise et exporte ».

## Engagement de sprint

| Story | Tâche technique | Rôle | Est. | État |
|---|---|---|---|---|
| US-09 | Catalogue des sujets validés avec recherche plein texte | Dev 3 | 3 | Terminé |
| US-10 | Fiche détaillée d'un sujet avec places restantes | Dev 3 | 2 | Terminé |
| US-11 | Dépôt d'une candidature motivée et suivi de son état | Dev 1 | 3 | Terminé |
| US-12 | Règles pures de candidature (statut, doublon, capacité, affectation) + tests | Dev 2 | 3 | Terminé |
| US-13 | Décision de l'enseignant avec note et notification | Dev 2 | 5 | Terminé |
| US-14 | Affectation atomique, refus des autres candidatures, contrainte d'unicité | Dev 2 | 3 | Terminé |
| US-15 | Supervision des affectations, étudiants sans sujet, filtres | Dev 1 | 5 | Terminé |
| US-16 | Export PDF et Excel de l'état des affectations | Dev 1 | 3 | Terminé |
| US-17 | Annulation d'une affectation avec motif et réouverture de la candidature | Dev 1 | 2 | Terminé |
| E8 | Tests d'intégration et parcours E2E du sprint | Dev 3 | 3 | Terminé |

**Total engagé :** 32 points · **Livré :** 32 points.

## Definition of Done — vérification

- [x] Règles de candidature couvertes par des tests unitaires
- [x] Affectation et décisions testées en intégration sur base réelle (PGlite)
- [x] Contrainte d'unicité de l'affectation vivante vérifiée par la base
- [x] Accès aux pages étudiantes et enseignantes contrôlé par rôle
- [x] Exports PDF et Excel générés et vérifiés (en-tête, colonnes, valeurs)
- [x] Pipeline CI vert et parcours E2E du sprint vert sur build de production
- [x] Journal d'audit et notifications écrits dans la transaction de décision

## Décisions

- L'acceptation d'une candidature **refuse automatiquement** les autres candidatures
  en attente de l'étudiant : c'est la lecture retenue de la règle « une seule
  affectation définitive ».
- L'annulation d'une affectation par l'administration repasse la candidature en
  « retirée » afin que l'étudiant puisse candidater de nouveau.
- Les exports sont générés côté serveur à partir de la même requête filtrée que
  l'écran, pour éviter toute divergence entre l'affichage et le fichier.
