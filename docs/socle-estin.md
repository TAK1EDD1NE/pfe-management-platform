# Intégration du socle ESTIN dans la plateforme PFE

- **Décision** : [ADR-004](adr/004-integration-socle-estin.md)
- **Socle** : `ESTIN-Developers/estin-plateforme` (branche `main`, sprint 3, contrat P2 v1.0.0)
- **Périmètre de ce document** : ce que la plateforme PFE reprend du socle, comment la lancer
  avec, ce qui reste à demander aux équipes plateforme.

## 1. Principe

Le professeur du module Scrum a demandé d'**utiliser le socle partagé** et de ne pas
réimplémenter ce qui existe déjà. La plateforme PFE garde son dépôt et son application
(migration vers `modules/pfe/` du monorepo non retenue à ce stade, voir ADR-004), mais :

| Besoin | Avant | Maintenant |
|---|---|---|
| Connexion, rôles, comptes | table `users`, mot de passe bcrypt, iron-session, `/login` | **Keycloak `realm estin`** (P1) : OIDC code + PKCE, cookie chiffré, rôles `student`/`teacher`/`administration`/`department-head` mappés vers `STUDENT`/`TEACHER`/`ADMIN` |
| Étudiants, enseignants, départements, promotions, groupes, salles | tables `student_profiles`, `teacher_profiles`, `formations`, `specialities`, `groups`, `rooms` | **API `/api/v1/core-data/…`** (P2) : lecture à la demande, seul l'identifiant (`etu-0083`, `ens-0010`, `sal-b101`, `pro-2026-3cs-ia`, `grp-2026-3cs-ia-g1`) est stocké |
| Contrat de données | — | `contracts/referentiel.openapi.yaml` copié du socle, types générés par `openapi-typescript` (`src/lib/estin/core-data/referentiel.d.ts`) |
| Erreurs | — | le client relaie le format commun `{ code, message, detail }` (`CoreDataError`) |

Ce qui reste **local au module** (données de son domaine, aucune équivalence dans le socle) :
sujets, candidatures, affectations, documents, soutenances, rapports, journal d'audit,
notifications in-app.

## 2. Plan d'intégration (réalisé)

| Étape | Contenu | Statut |
|---|---|---|
| 0. Constat | lecture du monorepo : rôles et claims P1, contrat P2, gabarit P3, `interfaces.md` | fait |
| 1. Branchage identité | copie de `@estin/identity-core` 0.1.0 et `@estin/identity-web` 0.2.0 dans `src/lib/estin/identity/` ; routes `/connexion`, `/connexion/demarrer`, `/connexion/retour`, `/deconnexion` ; proxy Next `src/proxy.ts` (session obligatoire + rôles + renouvellement du jeton) | fait |
| 2. Suppression de l'identité locale | tables `users`, `teacher_profiles`, `student_profiles` supprimées ; `iron-session`, `bcryptjs`, `rate_limits`, formulaire mot de passe supprimés | fait |
| 3. Client référentiel | `src/lib/estin/core-data/client.ts` (lecture paginée, filtres, erreurs), `server.ts` (jeton utilisateur ou `CORE_DATA_TOKEN`), `src/lib/services/reference.ts` (annuaires, libellés) | fait |
| 4. Schéma du module | colonnes `teacher_id`, `student_id`, `uploaded_by`, `room_id`, `created_by`, `author_id`, `actor_id` en `text` (identifiants du socle) ; migration `drizzle/0001_socle_estin.sql` ; plus aucune table de référence locale | fait |
| 5. Services | candidatures, affectations, sujets, soutenances, dossiers, tableau de bord, journal : jointures vers les tables de personnes remplacées par des lectures du référentiel ; filtres `departmentId` / `cohortId` / `groupId` | fait |
| 6. Jeu de démonstration | `npm run db:seed` réécrit avec les identifiants du jeu fictif P2 (`etu-0083`…, `ens-0010`, `ens-0009`, `sal-*`) | fait |
| 7. Tests | maquette `fetch` du référentiel (`tests/helpers/core-data.ts`) : 79 tests, dont client P2, mapping des rôles, absence de tables de référence locales | fait |
| 8. Documentation | README, `.env.example`, ce document, ADR-004 | fait |
| 9. E2E | parcours Playwright rejoués contre le Keycloak et la maquette du socle (CI : services démarrés) | voir § 5 |

## 3. Lancer la plateforme avec le socle

```bash
# dans le clone du socle (ESTIN-Developers/estin-plateforme)
docker compose -f platform/shell/infra/docker-compose.yml up -d keycloak   # http://localhost:8080
node platform/core-data/mock/server.mjs                                    # http://localhost:4011

# dans pfe-platform
cp .env.example .env.local
npm install && npm run db:seed && npm run dev
```

Comptes de test du realm (mot de passe `estin-dev`) : `adm-0001@estin.dz` (administration),
`ens-0010@estin.dz` (enseignante), `ens-0009@estin.dz` (chef de département IA),
`ens-0018@estin.dz` (enseignante CYB), `etu-0083@estin.dz` (étudiant 3CS-IA),
`etu-0001@estin.dz` et `etu-0055@estin.dz` (étudiants), `tst-0001@estin.dz` (aucun rôle →
refusé partout).

Pour le service réel du référentiel (PostgreSQL + Prisma) : suivre
`platform/core-data/README.md` et pointer `CORE_DATA_URL` dessus (même contrat, donc aucun
changement de code). Le jeton de l'utilisateur connecté est transmis tel quel : les règles de
rôle et la minimisation (`birthDate`/`birthPlace`) sont appliquées par le noyau, pas par nous.

## 4. Points de vigilance

- **Copie du socle plutôt que paquet npm** : `@estin/identity-core` et `@estin/identity-web`
  sont `private: true` (pas publiés). Les fichiers sont copiés à l'identique dans
  `src/lib/estin/identity/` (voir `src/lib/estin/README.md`) ; seuls les chemins de
  l'application et les imports changent. Demande à P1/P3 : publier les paquets (ou fournir un
  paquet git) pour repasser sur une dépendance versionnée.
- **Résolution des noms** : la plateforme lit les enseignants (`/teachers`), départements,
  promotions/groups et salles (`/rooms`) à chaque écran concerné ; un compte `student` ne peut
  pas lister les étudiants (`403`), le repli fiche par fiche n'expose que sa propre fiche.
- **Sémantique des filtres** : les notions « formation / spécialité » du module PFE sont
  remplacées par les données du référentiel : **département**, **promotion** (`cohort`),
  **groupe**. Les colonnes et exports portent ces libellés.
- **Notifications** : le service de notifications du contrat P2 (`/notifications`) existe mais
  n'est pas déployé ni simulé par la maquette ; les notifications du module restent dans sa
  table. Les notifications « administration » sont adressées au destinataire collectif
  `administration` (le socle P1 ne donne pas la liste des comptes d'administration).
  Décision à reprendre quand P2 expose ce service.
- **Fichiers** : même situation pour le service `/files` de P2 ; les documents restent dans le
  stockage du module (Vercel Blob / disque local).
- **Déploiement Vercel** : le flux OIDC exige que l'URL publique soit enregistrée comme URI de
  retour dans le realm (`http://localhost:3000/*` seulement aujourd'hui) et que l'API du
  référentiel soit joignable publiquement. Demande au socle : URI de staging + URL de l'API P2.

## 5. Ce qui reste à faire

1. Demander à P1/P3 : publication des paquets `@estin/identity-*` (ou paquet git), URI de
   retour du déploiement PFE dans le realm, thème `estin` déjà fourni.
2. Demander à P2 : URL du service réel du référentiel sur staging ; décision sur l'usage des
   services `notifications` et `fichiers` du contrat.
3. E2E : les parcours Playwright se connectent via Keycloak (`ens-0010`, `adm-0001`,
   `etu-0083`…) et utilisent les identifiants du jeu P2 ; la CI démarre Keycloak et la
   maquette du référentiel avant `npm run test:e2e`.
