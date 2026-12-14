# Sprint 2 — Candidatures, affectations, dossiers et documents

**Période :** 1er → 14 décembre 2026
**Objectif de sprint :** boucler la chaîne « l'étudiant candidate → l'enseignant
affecte → l'administration supervise, exporte et contrôle les documents obligatoires ».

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
| US-18 | Dépôt de l'autorisation de soutenance par l'encadrant | Dev 1 | 2 | Terminé |
| US-19 | Dépôt du mémoire et du rapport de plagiat par l'étudiant | Dev 1 | 3 | Terminé |
| US-20 | Calcul de complétude et affichage du document manquant | Dev 2 | 3 | Terminé |
| US-21 | Téléchargement contrôlé, sans URL publique | Dev 2 | 3 | Terminé |
| US-22 | Versionnement et historique de remplacement | Dev 2 | 2 | Terminé |
| US-23 | Notifications de dépôt et de dossier complet | Dev 3 | 2 | Terminé |
| E8 | Tests d'intégration et parcours E2E de la chaîne candidature → affectation | Dev 3 | 3 | Terminé |
| E8 | Adaptateur de stockage local / Vercel Blob | Dev 1 | 3 | Terminé |
| E8 | Tests de règles, de services et parcours E2E des documents | Dev 3 | 3 | Terminé |

**Total engagé :** 53 points · **Livré :** 53 points.

## Definition of Done — vérification

- [x] Règles de candidature couvertes par des tests unitaires
- [x] Affectation et décisions testées en intégration sur base réelle (PGlite)
- [x] Contrainte d'unicité de l'affectation vivante vérifiée par la base
- [x] Accès aux pages étudiantes et enseignantes contrôlé par rôle
- [x] Exports PDF et Excel générés et vérifiés (en-tête, colonnes, valeurs)
- [x] Journal d'audit et notifications écrits dans la transaction de décision
- [x] Validation PDF et taille côté serveur (15 Mo), testée
- [x] Dépôt réservé au bon rôle et au bon dossier, testé
- [x] Versionnement : l'ancien document devient non actif, le nouveau le référence
- [x] Complétude calculée sur les documents actifs uniquement
- [x] Téléchargement contrôlé (administration, encadrant, étudiant concerné)
- [x] Notifications de dépôt et de dossier complet écrites en transaction
- [x] Parcours E2E dépôt → complétude → téléchargement → contrôle administration
- [x] Aucun fichier accessible par URL publique
- [x] Pipeline CI vert et parcours E2E du sprint verts sur build de production

## Décisions

- L'acceptation d'une candidature **refuse automatiquement** les autres candidatures
  en attente de l'étudiant : c'est la lecture retenue de la règle « une seule
  affectation définitive ».
- L'annulation d'une affectation par l'administration repasse la candidature en
  « retirée » afin que l'étudiant puisse candidater de nouveau.
- Les exports sont générés côté serveur à partir de la même requête filtrée que
  l'écran, pour éviter toute divergence entre l'affichage et le fichier.
- Le stockage passe par une interface unique : disque local en développement et CI,
  Vercel Blob privé en production (`BLOB_READ_WRITE_TOKEN`).
- Un nouveau dépôt du même type crée une **version** et désactive la précédente ;
  l'historique reste consultable par l'administration.
- La limite de 15 Mo est appliquée par l'application ; en production Vercel plafonne
  également le corps de requête à 4,5 Mo, ce qui est documenté dans
  `docs/deploiement.md` (les mémoires de démonstration restent sous cette limite).
