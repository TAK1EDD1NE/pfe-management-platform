# PFE ESTIN — Plateforme de gestion des projets de fin d'études

Plateforme web institutionnelle qui dématérialise le processus des projets de fin
d'études (PFE) : proposition des sujets par les enseignants, validation par
l'administration, candidatures et affectation des étudiants, suivi des documents
obligatoires, programmation des soutenances et archivage du rapport final.

Projet fil rouge du module **Scrum** — équipe de 5 étudiants, 3 sprints, avec
intégration et déploiement continus.

**Intégrée au socle ESTIN** (`ESTIN-Developers/estin-plateforme`) : la connexion passe par
le Keycloak du socle (P1) et les étudiants, enseignants, départements, promotions, groupes
et salles sont lus dans l'API du référentiel (P2, `/api/v1/core-data/…`) — le module PFE
n'en stocke que les identifiants. Voir [docs/socle-estin.md](docs/socle-estin.md) et
[ADR-004](docs/adr/004-integration-socle-estin.md).

## Rôles

| Rôle | Espace | Responsabilités |
|---|---|---|
| Administration | `/admin` | Valider les sujets, superviser les affectations, contrôler les dossiers, programmer les soutenances, consulter le journal d'audit |
| Enseignant | `/enseignant` | Proposer 2 à 3 sujets, examiner les candidatures, affecter les étudiants, déposer l'autorisation de soutenance |
| Étudiant | `/etudiant` | Consulter les sujets validés, candidater, suivre son affectation, déposer le mémoire et le rapport de plagiat |

## Comptes de démonstration (realm Keycloak `estin`)

| Rôle | Adresse de connexion | Mot de passe | Identifiant socle |
|---|---|---|---|
| Administration | `adm-0001@estin.dz` | `estin-dev` | `adm-0001` |
| Enseignant | `ens-0010@estin.dz` | `estin-dev` | `ens-0010` (Meriem Lounis, IA) |
| Enseignant | `ens-0009@estin.dz` | `estin-dev` | `ens-0009` (chef du département IA) |
| Enseignante | `ens-0018@estin.dz` | `estin-dev` | `ens-0018` (Lina Boukhalfa, CYB) |
| Étudiant | `etu-0083@estin.dz` | `estin-dev` | `etu-0083` (Karim Ouali, 3CS-IA) |
| Étudiant | `etu-0001@estin.dz` | `estin-dev` | `etu-0001` (Idir Boukhalfa, 1CP) |
| Étudiant | `etu-0055@estin.dz` | `estin-dev` | `etu-0055` (Nassim Mansouri, 1CS) |

Ces comptes sont **fictifs** (loi 18-07). Ils viennent du realm importé par le socle : la
plateforme PFE ne stocke ni mot de passe, ni compte, ni liste d'utilisateurs.

## Stack technique

- **Next.js 16** (App Router, React 19, TypeScript), Tailwind CSS 4, shadcn/ui
- **PostgreSQL** via Drizzle ORM (tables du module PFE uniquement) ; **PGlite** en local et CI
- **Identité** : Keycloak du socle ESTIN (OIDC code + PKCE, cookie de session chiffré —
  code de `@estin/identity-web` / `@estin/identity-core` repris dans `src/lib/estin/`)
- **Données de référence** : API du noyau P2, contrat OpenAPI v1.0.0 (`contracts/`), types
  générés (`npm run contracts:generate`), erreurs `{ code, message, detail }`
- Validation serveur avec **Zod**, journal d'audit et notifications en base
- **Vitest** (règles métier et services, maquette `fetch` du référentiel), **Playwright** (E2E)
- **GitHub Actions** : lint → types → tests → build → E2E → déploiement Vercel

## Démarrage local

Prérequis : Node 24 (ou 22), un clone du socle `estin-plateforme` et Docker pour Keycloak.

```bash
# 1. Services du socle : Keycloak (realm estin, port 8080) + maquette du référentiel P2 (4011)
docker compose -f ../estin-plateforme/platform/shell/infra/docker-compose.yml up -d keycloak
node ../estin-plateforme/platform/core-data/mock/server.mjs     # port 4011

# 2. Plateforme PFE
npm install
cp .env.example .env.local
npm run db:seed        # jeu de démonstration (sujets, candidatures, dossiers)
npm run dev            # http://localhost:3000
```

Se connecter : `/connexion` → adresse `@estin.dz` → mot de passe chez Keycloak.
Sans les deux services du socle, la connexion et les écrans qui lisent le référentiel
(étudiants, enseignants, salles) ne répondent pas : c'est le socle qui fournit ces données.

Avec `DATABASE_URL` (Neon, Supabase…), appliquer les migrations : `npm run db:migrate` puis
`npm run db:seed`. Mettre aussi `IDENTITY_ISSUER_URL`, `IDENTITY_WEB_BASE_URL` (URL publique,
enregistrée comme URI de retour dans le realm), `IDENTITY_SESSION_SECRET` et `CORE_DATA_URL`
dans l'environnement de déploiement.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Tests unitaires et d'intégration (Vitest) |
| `npm run test:e2e` | Parcours Playwright (socle requis : Keycloak + maquette P2) |
| `npm run db:generate` | Génère une migration Drizzle |
| `npm run db:migrate` | Applique les migrations à `DATABASE_URL` |
| `npm run db:seed` | Réinitialise et remplit la base de démonstration |
| `npm run contracts:sync` | Recopie le contrat du référentiel depuis `estin-plateforme` |
| `npm run contracts:generate` | Régénère les types TypeScript du contrat P2 |

## Fonctionnalités livrées

- **Sujets** : fiche complète, cycle de vie en 7 statuts, validation motivée,
  quota de 3 sujets ouverts par enseignant, historique d'audit.
- **Candidatures** : catalogue filtrable, candidature motivée, retrait, décision de
  l'enseignant, affectation automatique et refus des candidatures concurrentes.
- **Affectations** : supervision administrative, filtres département/promotion/groupe/
  encadrant, étudiants sans sujet, export PDF et Excel.
- **Dossiers** : autorisation de soutenance, mémoire et rapport de plagiat,
  versionnement, calcul de complétude, téléchargement authentifié.
- **Soutenances** : programmation avec contrôle des conflits (salle, jury, étudiant,
  encadrant), jury de trois membres avec président, rapport final et archivage.
- **Pilotage** : tableau de bord, notifications et journal d'audit de toutes les
  décisions, noms des acteurs résolus via le référentiel.

## Architecture

```
src/
├── app/                    # routes, layouts et actions serveur
│   ├── (admin)/admin/      # espace administration
│   ├── (enseignant)/       # espace enseignant
│   ├── (etudiant)/         # espace étudiant
│   ├── connexion/          # /connexion, /connexion/demarrer, /connexion/retour (OIDC)
│   ├── deconnexion/        # POST /deconnexion (fin de session Keycloak)
│   └── api/                # exports, dépôt/téléchargement de documents
├── components/             # shell, tableaux, formulaires, primitives UI
├── lib/
│   ├── db/                 # schéma Drizzle du module, connexion, migrations, seed
│   ├── domain/             # règles métier pures et testées
│   ├── services/           # cas d'usage (base + référentiel P2 + audit + notifications)
│   ├── auth/               # rôles applicatifs dérivés des claims du socle
│   ├── estin/              # code repris du socle : identité (P1) et client référentiel (P2)
│   ├── validation/         # schémas Zod
│   └── i18n/               # libellés français
└── proxy.ts                # proxy Next.js du socle : session obligatoire, rôles, renouvellement
```

Les règles métier (cycle de vie des sujets, quota d'encadrement, complétude des
dossiers, conflits de soutenance) vivent dans `src/lib/domain` et sont testées
indépendamment de la base. Les services orchestrent base + audit + notifications
dans une même transaction et lisent les personnes/salles via le référentiel P2.

## Documentation

- `docs/socle-estin.md` — ce que la plateforme reprend du socle ESTIN, et comment
- `docs/adr/` — décisions d'architecture (base, UI, [intégration du socle](docs/adr/004-integration-socle-estin.md))
- `docs/scrum/` — backlog produit, backlogs de sprint, Definition of Done, revues,
  rétrospectives, journal des revues de code, métriques DORA
- `docs/deploiement.md` — déploiement Vercel + Neon et reconstruction Docker
- `docs/architecture.md` — vue d'ensemble des composants et des flux
