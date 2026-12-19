# Revue de sprint 3

**Date :** 24 décembre 2026 · **Durée :** 60 min
**Participants :** équipe (5), encadrant du module

## Incrément présenté

1. Programmation d'une soutenance à partir d'un dossier complet.
2. Détection des conflits de salle, de jury, d'étudiant et d'encadrant.
3. Composition contrôlée du jury (trois membres, un président, encadrant exclu).
4. Dépôt du rapport de soutenance par le président du jury ou l'administration.
5. Consultation par l'étudiant de sa convocation, du jury et du rapport.
6. Tableau de bord complet et journal d'audit.
7. Produit déployé par la chaîne CI/CD et note de reconstruction Docker.

## Démonstration

1. Administration → programmation d'une soutenance pour un dossier complet.
2. Tentative de programmation en conflit de salle → refus explicite.
3. Connexion du président du jury → dépôt du rapport avec note et observations.
4. Connexion étudiante → consultation de la convocation et téléchargement du rapport.
5. Journal d'audit : programmation, dépôt du rapport, décisions antérieures.

## Métriques du sprint

| Indicateur | Valeur |
|---|---|
| Stories engagées / terminées | 10 / 10 |
| Points livrés | 33 / 33 |
| Tests unitaires et d'intégration | 77 verts |
| Parcours E2E | 6 verts (build de production) |
| Pipeline CI | Vert sur `main` |
| Livraisons tagguées | `sprint-1` à `sprint-3`, `v1.0.0` |

## Retours et décisions

- Le jury de démonstration a validé la clarté du refus en cas de conflit : le message
  nomme la cause (salle, jury, étudiant, encadrant).
- L'encadrant demande que le rapport soit archivé avec le dossier : c'est le cas, il
  apparaît dans les documents du projet et dans le dossier administratif.
- Décision : la version `v1.0.0` est la livraison finale du module.
