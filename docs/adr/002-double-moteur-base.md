# ADR-002 — Un seul module de base, deux moteurs

**Statut :** accepté · **Date :** 2026-11-15

## Contexte

Les tests et la CI ne doivent dépendre d'aucun service externe, tandis que la
production utilise PostgreSQL managé (Neon). Deux chemins de code séparés auraient
divergé au premier changement de schéma.

## Décision

Un unique point d'accès `getDb()` dans `src/lib/db/index.ts` :

1. `DATABASE_URL` défini → pilote `postgres` (pool limité, `prepare: false` pour les
   poolers, TLS explicite).
2. Sinon → PGlite dans `.data/pg` (ou `PGLITE_DIR`), migrations appliquées au premier
   démarrage.

Le schéma Drizzle et les migrations SQL sont identiques pour les deux moteurs.

## Conséquences

- Les tests d'intégration exercent le même schéma que la production.
- Les migrations ne s'exécutent jamais automatiquement en production : c'est une
  étape opérateur (`npm run db:migrate`).
- PGlite n'est pas utilisable sur un hébergement sans système de fichiers persistant ;
  `DATABASE_URL` est obligatoire sur Vercel (voir `docs/deploiement.md`).
