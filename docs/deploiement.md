# Déploiement et reconstruction

## 1. Production : Vercel + Neon

Prérequis socle ESTIN : le realm Keycloak (P1) doit autoriser l'URL publique de la plateforme
comme URI de retour (`<url>/connexion/retour`, via une demande à l'équipe P1) et l'API du
référentiel (P2) doit être joignable ; voir `docs/socle-estin.md`.

1. Installer l'intégration **Neon** depuis le Marketplace Vercel (« Create New Neon
   Account ») : elle crée la base et injecte `DATABASE_URL` dans le projet.
2. Utiliser la chaîne **pooled** (`...-pooler...`) et garder `DATABASE_POOL_MAX=3`.
3. Ajouter les variables dans l'environnement **Production** (et Preview si besoin) :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | chaîne Neon poolée, `sslmode=require` |
| `IDENTITY_ISSUER_URL` | `https://<keycloak>/realms/estin` — realm du socle (P1), l'URL publique du déploiement doit être autorisée en retour OIDC |
| `IDENTITY_WEB_BASE_URL` | URL publique du déploiement, sans `/` final (ex. `https://pfe.vercel.app`) |
| `IDENTITY_SESSION_SECRET` | 32 caractères minimum, secret distinct par environnement (`openssl rand -base64 32`) |
| `CORE_DATA_URL` | URL publique de l'API du référentiel (P2, `/api/v1/core-data/…`) |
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
IDENTITY_SESSION_SECRET='...' docker compose up --build
```

Reconstruction manuelle de l'image applicative :

```bash
docker build --target runner -t pfe-estin .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL='postgres://pfe:pfe@host:5432/pfe' \
  -e IDENTITY_SESSION_SECRET='...' -e CORE_DATA_URL='http://host.docker.internal:4011' pfe-estin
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
