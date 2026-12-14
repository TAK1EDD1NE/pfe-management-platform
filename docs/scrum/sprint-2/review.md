# Revue de sprint 2

**Date :** 14 décembre 2026 · **Durée :** 60 min
**Participants :** équipe (5), encadrant du module

## Incrément présenté

1. Catalogue des sujets validés, recherche et fiche détaillée avec places restantes.
2. Candidature motivée, retrait d'une candidature en attente, suivi de l'état.
3. Décision de l'enseignant (acceptation avec affectation immédiate ou refus motivé).
4. Supervision administrative des affectations avec filtres et détection des étudiants
   sans sujet.
5. Export PDF et Excel de l'état des affectations, aligné sur les filtres affichés.
6. Annulation d'une affectation avec motif, tracée et notifiée.
7. Dépôt de l'autorisation de soutenance par l'encadrant, avec notification.
8. Dépôt du mémoire et du rapport de plagiat par l'étudiant.
9. Calcul de complétude et affichage précis du document manquant.
10. Versionnement des documents : remplacement sans perte de l'historique.
11. Téléchargement authentifié, jamais par URL publique.
12. Vue administration des dossiers complets et incomplets, avec filtres.

## Démonstration

1. Connexion étudiante → candidature à un sujet → état « En attente ».
2. Connexion enseignante → acceptation de la candidature → affectation créée.
3. Vérification côté étudiant : le projet apparaît sur la vue d'ensemble.
4. Connexion administration → filtrage par formation → export PDF puis Excel.
5. Annulation d'une affectation → la candidature repasse en « retirée ».
6. Connexion enseignante → ouverture du dossier d'un étudiant → dépôt de
   l'autorisation.
7. Connexion étudiante → dépôt du mémoire puis du rapport de plagiat → dossier
   complet.
8. Téléchargement d'un document depuis l'espace étudiant.
9. Connexion administration → page « Dossiers » → le dossier apparaît complet.

## Métriques du sprint

| Indicateur | Valeur |
|---|---|
| Stories engagées / terminées | 18 / 18 |
| Points livrés | 53 / 53 |
| Tests unitaires et d'intégration | 60 verts |
| Parcours E2E | 5 verts (build de production) |
| Pipeline CI | Vert sur `main` |
| Déploiements en production | 0 (démonstration locale, stockage disque) |

## Retours et décisions

- L'encadrant demande que l'export respecte **exactement** les filtres de l'écran :
  c'est le cas, les liens d'export reprennent la chaîne de requête courante.
- Question sur les étudiants sans sujet : le compteur du tableau de bord et la page
  « Étudiants » les identifient ; le filtre « Sans sujet » est ajouté.
- L'encadrant valide le principe d'un dossier incomplet bloquant : la programmation
  de soutenance du sprint 3 s'appuiera sur ce calcul.
- Demande de conserver l'historique des remplacements : le versionnement est en
  place, l'écran d'administration affiche la version active.
- Action : préparer la programmation des soutenances et la vérification des conflits
  de salle et de jury au sprint 3.
