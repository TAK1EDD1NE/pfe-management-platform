# PFE ESTIN — Plateforme de gestion des projets de fin d'études

Plateforme web institutionnelle qui dématérialise le processus des projets de fin
d'études (PFE) : proposition des sujets par les enseignants, validation par
l'administration, candidatures et affectation des étudiants, suivi des documents
obligatoires, programmation des soutenances et archivage du rapport final.

Projet fil rouge du module **Scrum** — équipe de 5 étudiants, 3 sprints, avec
intégration et déploiement continus.

## Rôles

| Rôle | Espace | Responsabilités |
|---|---|---|
| Administration | `/admin` | Valider les sujets, superviser les affectations, contrôler les dossiers, programmer les soutenances, consulter le journal d'audit |
| Enseignant | `/enseignant` | Proposer 2 à 3 sujets, examiner les candidatures, affecter les étudiants, déposer l'autorisation de soutenance |
| Étudiant | `/etudiant` | Consulter les sujets validés, candidater, suivre son affectation, déposer le mémoire et le rapport de plagiat |

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administration | `admin@estin.dz` | `Admin123!` |
| Enseignant | `k.benali@estin.dz` | `Prof123!` |
| Étudiant | `amine.mansouri@estin.dz` | `Etudiant123!` |

Les autres comptes enseignants suivent le modèle `p.nom@estin.dz` (mot de passe
`Prof123!`) et les étudiants `prenom.nom@estin.dz` (`Etudiant123!`).

## Stack technique

- **Next.js 16** (App Router, React 19, TypeScript), Tailwind CSS 4, shadcn/ui
- **PostgreSQL** via Drizzle ORM ; **PGlite** embarqué en local et dans la CI
- Authentification par cookie scellé (`iron-session`) + `bcryptjs`, contrôle d'accès par rôle
- Validation serveur avec **Zod**, journal d'audit et notifications en base
- **Vitest** (règles métier et services), **Playwright** (parcours de bout en bout)
- **GitHub Actions** : lint → types → tests → build → E2E → déploiement Vercel

## Démarrage local

```bash
npm install
cp .env.example .env.local     # facultatif : sans DATABASE_URL, PGlite est utilisé
npm run db:seed                # jeu de données de démonstration
npm run dev                    # http://localhost:3000
```

Sans `DATABASE_URL`, la base PGlite est créée dans `.data/pg` et migrée
automatiquement. Avec `DATABASE_URL` (Neon, Supabase…), appliquer les migrations :

```bash
npm run db:migrate
npm run db:seed
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Tests unitaires et d'intégration (Vitest) |
| `npm run test:e2e` | Parcours Playwright sur une base dédiée |
| `npm run db:generate` | Génère une migration Drizzle |
| `npm run db:migrate` | Applique les migrations à `DATABASE_URL` |
| `npm run db:seed` | Réinitialise et remplit la base de démonstration |

## Fonctionnalités livrées

- **Sujets** : fiche complète, cycle de vie en 7 statuts, validation motivée,
  quota de 3 sujets ouverts par enseignant, historique d'audit.
- **Candidatures** : catalogue filtrable, candidature motivée, retrait, décision de
  l'enseignant, affectation automatique et refus des candidatures concurrentes.
- **Affectations** : supervision administrative, filtres formation/spécialité/groupe/
  encadrant, étudiants sans sujet, export PDF et Excel.
- **Dossiers** : autorisation de soutenance, mémoire et rapport de plagiat,
  versionnement, calcul de complétude, téléchargement authentifié.
- **Soutenances** : programmation avec contrôle des conflits (salle, jury, étudiant,
  encadrant), jury de trois membres avec président, rapport final et archivage.
- **Pilotage** : tableau de bord, notifications et journal d'audit de toutes les
  décisions.

## Architecture

```
src/
├── app/                    # routes, layouts et actions serveur
│   ├── (admin)/admin/      # espace administration
│   ├── (enseignant)/       # espace enseignant
│   ├── (etudiant)/         # espace étudiant
│   └── (auth)/login/       # authentification
├── components/             # shell, tableaux, formulaires, primitives UI
└── lib/
    ├── db/                 # schéma Drizzle, connexion, migrations, seed
    ├── domain/             # règles métier pures et testées
    ├── services/           # cas d'usage transactionnels (audit + notifications)
    ├── auth/               # sessions, rôles, limitation de tentatives
    ├── validation/         # schémas Zod
    └── i18n/               # libellés français
```

Les règles métier (cycle de vie des sujets, quota d'encadrement, complétude des
dossiers, conflits de soutenance) vivent dans `src/lib/domain` et sont testées
indépendamment de la base. Les services orchestrent base + audit + notifications
dans une même transaction.

## Documentation

- `docs/adr/` — décisions d'architecture (PGlite externalisé, double moteur de base,
  interface institutionnelle)
- `docs/scrum/` — backlog produit, backlogs de sprint, Definition of Done, revues,
  rétrospectives, journal des revues de code, métriques DORA
- `docs/deploiement.md` — déploiement Vercel + Neon et reconstruction Docker
- `docs/architecture.md` — vue d'ensemble des composants et des flux
