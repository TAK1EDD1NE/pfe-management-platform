# Revue de sprint 2

**Date :** 7 décembre 2026 · **Durée :** 45 min
**Participants :** équipe (5), encadrant du module

## Incrément présenté

1. Catalogue des sujets validés, recherche et fiche détaillée avec places restantes.
2. Candidature motivée, retrait d'une candidature en attente, suivi de l'état.
3. Décision de l'enseignant (acceptation avec affectation immédiate ou refus motivé).
4. Supervision administrative des affectations avec filtres et détection des étudiants
   sans sujet.
5. Export PDF et Excel de l'état des affectations, aligné sur les filtres affichés.
6. Annulation d'une affectation avec motif, tracée et notifiée.

## Démonstration

1. Connexion étudiante → candidature à un sujet → état « En attente ».
2. Connexion enseignante → acceptation de la candidature → affectation créée.
3. Vérification côté étudiant : le projet apparaît sur la vue d'ensemble.
4. Connexion administration → filtrage par formation → export PDF puis Excel.
5. Annulation d'une affectation → la candidature repasse en « retirée ».

## Métriques du sprint

| Indicateur | Valeur |
|---|---|
| Stories engagées / terminées | 10 / 10 |
| Points livrés | 32 / 32 |
| Tests unitaires et d'intégration | 48 verts |
| Parcours E2E | 4 verts (build de production) |
| Pipeline CI | Vert sur `main` |
| Déploiements en production | 0 (déploiement de démonstration local via Docker) |

## Retours et décisions

- L'encadrant demande que l'export respecte **exactement** les filtres de l'écran :
  c'est le cas, les liens d'export reprennent la chaîne de requête courante.
- Question sur les étudiants sans sujet : le compteur du tableau de bord et la page
  « Étudiants » les identifient ; le filtre « Sans sujet » est ajouté.
- Action : préparer les règles de complétude des dossiers pendant le sprint 2.
