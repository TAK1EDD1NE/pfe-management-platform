# Sprint 3 — Soutenances, rapports et pilotage

**Période :** 15 → 24 décembre 2026
**Objectif de sprint :** programmer les soutenances sans conflit, déposer le rapport
final et livrer la version déployée du produit.

## Engagement de sprint

| Story | Tâche technique | Rôle | Est. | État |
|---|---|---|---|---|
| US-24 | Formulaire de programmation (dossier, date, créneau, salle, jury) | Dev 1 | 5 | Terminé |
| US-25 | Vérification des conflits salle, jury, étudiant, encadrant | Dev 2 | 5 | Terminé |
| US-26 | Composition du jury : 3 membres distincts, président, encadrant exclu | Dev 2 | 3 | Terminé |
| US-27 | Dépôt du rapport de soutenance par le président ou l'administration | Dev 1 | 3 | Terminé |
| US-28 | Archive numérique du dossier et consultation du rapport | Dev 3 | 2 | Terminé |
| US-29 | Tableau de bord : dossiers prêts, soutenances, rapports | Dev 3 | 3 | Terminé |
| US-30 | Journal d'audit filtrable et paginé | Dev 2 | 2 | Terminé |
| US-31 | Pipeline CI/CD complet et note de déploiement | Dev 1 | 5 | Terminé |
| US-32 | Métriques DORA calculées à partir des livraisons | Dev 2 | 2 | Terminé |
| E8 | Parcours E2E de bout en bout (programmation → rapport) | Dev 3 | 3 | Terminé |

**Total engagé :** 33 points · **Livré :** 33 points.

## Definition of Done — vérification

- [x] Créneaux validés (08:00–18:00, date non passée, fin après début)
- [x] Conflits détectés et testés pour la salle, le jury, l'étudiant et l'encadrant
- [x] Jury contrôlé : trois membres distincts, un président, encadrant exclu
- [x] Programmation impossible sans dossier complet
- [x] Rapport réservé au président du jury ou à l'administration
- [x] Statuts de soutenance mis à jour et journalisés
- [x] Tableau de bord et journal d'audit complets
- [x] Parcours E2E programmation → rapport → consultation étudiante vert
- [x] `lint`, `typecheck`, tests, build et E2E verts dans la CI

## Décisions

- Les conflits sont calculés sur les soutenances non annulées du même jour, avec
  chevauchement strict des créneaux.
- L'encadrant est exclu du jury de son propre projet ; le président est désigné parmi
  les trois membres.
- Le rapport est un document PDF unique par soutenance, associé au dossier numérique
  et téléchargeable uniquement par les ayants droit.
