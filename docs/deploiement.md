# Déploiement et reconstruction

## 1. Production : Vercel + Neon

1. Installer l'intégration **Neon** depuis le Marketplace Vercel (« Create New Neon
   Account ») : elle crée la base et injecte `DATABASE_URL` dans le projet.
2. Utiliser la chaîne **pooled** (`...-pooler...`) et garder `DATABASE_POOL_MAX=3`.
3. Ajouter les variables dans l'environnement **Production** (et Preview si besoin) :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | chaîne Neon poolée, `sslmode=require` |
| `SESSION_SECRET` | 32 caractères minimum, secret distinct par environnement |
| `BLOB_READ_WRITE_TOKEN` | jeton du store Vercel Blob (documents) |

4. Depuis un poste opérateur, appliquer le schéma puis le jeu de démonstration :

```bash
DATABASE_URL='postgres://…?sslmode=require' npm run db:migrate
DATABASE_URL='postgres://…?sslmode=require' npm run db:seed
```

5. Déployer. Le projet est relié au dépôt Git : **un push sur `main` déclenche le
   déploiement**. Le workflow CI exécute d'abord lint, types, tests, build et E2E.
6. Vérifier la provenance du build :

```bash
npx vercel ls --json | head
git rev-parse HEAD
```

Le champ `meta.githubCommitSha` du dernier déploiement doit correspondre au commit
poussé.

### Région

Les fonctions et la base doivent être dans la même région (par exemple `fra1` ou
`eu-central-1`). Un décalage transatlantique ajoute 300 à 500 ms par requête
authentifiée. Renseigner `regions` dans `vercel.json` si nécessaire.

## 2. Reconstruction locale en Docker

```bash
docker compose up --build
```

La stack démarre PostgreSQL, applique les migrations (service `migrate`), puis lance
l'application sur http://localhost:3000. Pour changer le secret :

```bash
SESSION_SECRET='...' docker compose up --build
```

Reconstruction manuelle de l'image applicative :

```bash
docker build --target runner -t pfe-estin .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL='postgres://pfe:pfe@host:5432/pfe' \
  -e SESSION_SECRET='...' pfe-estin
```

Le `Dockerfile` comporte trois étapes : `builder` (build Next.js), `migrator`
(migrations Drizzle) et `runner` (image finale non-root, sans code source mais avec
les dépendances d'exécution).

## 3. Base de données locale sans Docker

Sans `DATABASE_URL`, l'application utilise **PGlite** dans `.data/pg`, migré
automatiquement au démarrage. C'est le mode utilisé par les tests et la CI.

## 4. Métriques de déploiement

- Chaque livraison est taguée `sprint-N` ou `release-X`.
- Les incidents sont consignés dans `docs/metrics/incidents.json`.
- `node scripts/dora.mjs` recalcule fréquence de déploiement, taux d'échec et MTTR.
