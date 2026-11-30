# ADR-001 — Externaliser PGlite du bundle serveur

**Statut :** accepté · **Date :** 2026-11-15

## Contexte

PGlite est utilisé comme base embarquée en développement et dans la CI. Au premier
appel de connexion sous Next.js, l'initialisation échouait avec :

```
TypeError: The "path" argument must be of type string or an instance of Buffer or URL.
```

Le paquet était inclus dans le bundle serveur : son chargement interne de fichiers
(WASM, système de fichiers) recevait une `URL` là où `node:path` attend une chaîne.

## Décision

Déclarer `@electric-sql/pglite` (et `postgres`) dans `serverExternalPackages` du
fichier `next.config.ts`, afin qu'ils soient chargés depuis `node_modules` à
l'exécution plutôt que transformés par le bundler.

## Conséquences

- L'initialisation fonctionne en développement comme en build de production.
- L'image Docker copie explicitement `node_modules/@electric-sql` dans l'étape finale
  pour que le paquet reste disponible.
- En production, `DATABASE_URL` est défini : PGlite n'est jamais instancié.
