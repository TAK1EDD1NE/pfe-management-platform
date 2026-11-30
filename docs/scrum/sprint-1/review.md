# Revue de sprint 1

**Date :** 30 novembre 2026 · **Durée :** 45 min
**Participants :** équipe (5), encadrant du module

## Incrément présenté

Une application déployable avec :

1. Connexion institutionnelle et espaces distincts pour les trois rôles.
2. File de validation des sujets côté administration (filtres, recherche, pagination).
3. Création, modification et soumission d'un sujet côté enseignant, avec quota.
4. Décision motivée (valider / refuser / demander des modifications) et notification.
5. Journal d'audit consultable et jeu de données de démonstration complet.

## Démonstration

1. Connexion enseignant → création d'un sujet → soumission.
2. Connexion administration → ouverture du sujet → validation avec commentaire.
3. Vérification de la notification côté enseignant et de la ligne d'audit.
4. Tentative d'accès à `/admin` avec un compte étudiant → redirection vers son espace.

## Métriques du sprint

| Indicateur | Valeur |
|---|---|
| Stories engagées / terminées | 16 / 16 |
| Points livrés | 48 / 48 |
| Tests unitaires et d'intégration | 29 verts |
| Parcours E2E | 3 verts (build de production) |
| Pipeline CI | Vert sur `main` |
| Déploiements en production | 0 (premier déploiement prévu au sprint 3) |

## Retours et décisions

- L'encadrant demande que le motif de refus soit **obligatoire** : déjà appliqué et
  testé (`COMMENT_REQUIRED`).
- Question sur la traçabilité des décisions : le journal d'audit répond au besoin,
  il sera complété par les affectations au sprint 2.
- Décision : le catalogue étudiant reste fermé tant que la validation n'est pas en
  place, pour éviter les candidatures sur des sujets non conformes.
- Action : préparer le jeu de données de démonstration des affectations avant la
  revue du sprint 2.
