# Backlog produit — PFE ESTIN

Priorités : **M** (must), **S** (should), **C** (could). Estimation en points
d'équipe (suite de Fibonacci). Chaque story est reliée à un sprint.

## Épopées

| ID | Épopée | Objectif |
|---|---|---|
| E1 | Socle et comptes | Base technique, authentification, rôles, données institutionnelles |
| E2 | Sujets de PFE | Proposition, validation et publication des sujets |
| E3 | Candidatures | Catalogue étudiant, candidatures, décision de l'enseignant |
| E4 | Affectations | Affectation, quotas, supervision et exports administratifs |
| E5 | Dossiers | Documents obligatoires, versions et complétude |
| E6 | Soutenances | Programmation, jurys, conflits et rapport final |
| E7 | Pilotage | Tableau de bord, journal d'audit, notifications |
| E8 | Qualité et DevOps | Tests, CI/CD, déploiement, métriques DORA |

## Stories

| ID | Épopée | Story | Prio | Sprint | Pts |
|---|---|---|---|---|---|
| US-01 | E1 | En tant qu'utilisateur, je me connecte avec mon compte institutionnel et j'arrive sur mon espace | M | 1 | 3 |
| US-02 | E1 | En tant qu'administrateur, je consulte les listes d'étudiants et d'enseignants importées | M | 1 | 2 |
| US-03 | E1 | En tant qu'utilisateur, je ne peux pas accéder à l'espace d'un autre rôle | M | 1 | 2 |
| US-04 | E2 | En tant qu'enseignant, je crée et modifie un brouillon de sujet complet | M | 1 | 5 |
| US-05 | E2 | En tant qu'enseignant, je soumets un sujet et je suis limité à 3 sujets ouverts | M | 1 | 3 |
| US-06 | E2 | En tant qu'administrateur, je valide, refuse ou demande des modifications avec motif | M | 1 | 5 |
| US-07 | E2 | En tant qu'enseignant, je consulte la décision et l'historique de mon sujet | M | 1 | 2 |
| US-08 | E2 | En tant qu'administrateur, je filtre et recherche les sujets par statut et mot-clé | S | 1 | 2 |
| US-09 | E3 | En tant qu'étudiant, je parcours les sujets validés et je recherche par titre, technologie ou enseignant | M | 2 | 3 |
| US-10 | E3 | En tant qu'étudiant, je consulte la fiche détaillée d'un sujet | M | 2 | 2 |
| US-11 | E3 | En tant qu'étudiant, je candidate avec une motivation et je suis l'état de ma candidature | M | 2 | 3 |
| US-12 | E3 | En tant que système, je bloque les candidatures incompatibles (sujet non validé, déjà affecté, capacité atteinte) | M | 2 | 3 |
| US-13 | E4 | En tant qu'enseignant, je consulte les candidatures de mes sujets et je décide | M | 2 | 5 |
| US-14 | E4 | En tant qu'enseignant, j'affecte un étudiant et le système refuse les doubles affectations | M | 2 | 3 |
| US-15 | E4 | En tant qu'administrateur, je supervise toutes les affectations et repère les étudiants sans sujet | M | 2 | 5 |
| US-16 | E4 | En tant qu'administrateur, j'exporte l'état des affectations en PDF et Excel | S | 2 | 3 |
| US-17 | E4 | En tant qu'administrateur, j'annule une affectation avec motif (tracé) | C | 2 | 2 |
| US-18 | E5 | En tant qu'enseignant, je dépose l'autorisation de soutenance de mon étudiant | M | 2 | 2 |
| US-19 | E5 | En tant qu'étudiant, je dépose mon mémoire final et mon rapport de plagiat | M | 2 | 3 |
| US-20 | E5 | En tant que système, je calcule la complétude du dossier et j'indique le document manquant | M | 2 | 3 |
| US-21 | E5 | En tant qu'utilisateur autorisé, je télécharge un document sans URL publique | M | 2 | 3 |
| US-22 | E5 | En tant que système, je conserve l'historique des versions d'un document | S | 2 | 2 |
| US-23 | E5 | En tant qu'utilisateur, je reçois une notification quand un document est attendu | S | 2 | 2 |
| US-24 | E6 | En tant qu'administrateur, je programme une soutenance (date, créneau, salle, jury) | M | 3 | 5 |
| US-25 | E6 | En tant que système, je refuse les conflits salle / jury / étudiant / encadrant | M | 3 | 5 |
| US-26 | E6 | En tant qu'administrateur, je contrôle la composition du jury (3 membres, 1 président, pas l'encadrant) | M | 3 | 3 |
| US-27 | E6 | En tant que président du jury ou administrateur, je dépose le rapport de soutenance | M | 3 | 3 |
| US-28 | E6 | En tant qu'administrateur, je consulte l'archive numérique du PFE | S | 3 | 2 |
| US-29 | E7 | En tant qu'administrateur, je consulte les indicateurs du tableau de bord | M | 3 | 3 |
| US-30 | E7 | En tant qu'administrateur, je consulte le journal d'audit filtrable | M | 3 | 2 |
| US-31 | E8 | En tant qu'équipe, nous livrons un produit déployé par une chaîne automatisée | M | 3 | 5 |
| US-32 | E8 | En tant qu'équipe, nous suivons deux métriques DORA à chaque revue de sprint | M | 3 | 2 |

## Non retenu pour ce module (et pourquoi)

- Envoi d'e-mails réels : notifications en base suffisantes pour le périmètre ;
  l'adaptateur est documenté comme point d'extension.
- Optimiseur automatique de planning : la détection de conflits couvre l'exigence.
- Authentification SSO de l'établissement : les comptes sont importés depuis les listes.
- Application mobile : hors périmètre du module.
