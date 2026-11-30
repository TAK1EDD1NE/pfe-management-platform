# ADR-003 — Interface institutionnelle avec shadcn/ui

**Statut :** accepté · **Date :** 2026-11-16

## Contexte

L'outil est utilisé par l'administration, les enseignants et les étudiants sur des
postes variés. Le module exige un rendu sobre et lisible, pas une page marketing. Les
écrans sont denses : tableaux, filtres, formulaires longs, décisions.

## Décision

- shadcn/ui (Base UI) comme bibliothèque de composants, Tailwind CSS 4 pour les
  ajustements, jeu de couleurs slate + un accent bleu institutionnel.
- Barre latérale de 240 px, barre supérieure de 56 px, tableaux compacts, pagination
  serveur, libellés français centralisés.
- Aucune animation décorative, aucun dégradé, aucun « hero » : la hiérarchie visuelle
  porte l'information.

## Conséquences

- Les composants sont copiés dans le dépôt et versionnés avec le projet.
- Le thème se modifie en un seul endroit (`globals.css`).
- Les formulaires critiques restent utilisables sans JavaScript côté client (actions
  serveur et boutons de soumission natifs).
