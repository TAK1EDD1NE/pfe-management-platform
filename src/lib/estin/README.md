# Code repris du socle ESTIN (`ESTIN-Developers/estin-plateforme`)

Ces fichiers ne sont pas réécrits ici : ils sont **copiés du monorepo du socle** (branche `main`,
sprint 3) pour que la plateforme PFE utilise le même mécanisme que la coque, sans dépendre d'un
paquet npm privé (les paquets `@estin/*` sont `private: true` et ne sont pas publiés).

| Dossier | Origine | Version | Modifications |
|---|---|---|---|
| `identity/*.ts` | `platform/identity/core/src` (`@estin/identity-core`) | 0.1.0 | seuls les imports relatifs changent (suffixe `.js` retiré) |
| `identity/web/*.ts` | `platform/identity/web/src` (`@estin/identity-web`) | 0.2.0 | imports locaux ; dans `config.ts`, chemins de l'application (`/connexion`, `…/retour`, `/deconnexion`, accueil `/`) ; dans `role-rules.ts`, règles `/admin/*`, `/enseignant/*`, `/etudiant/*` |
| `core-data/referentiel.d.ts` (généré) | `platform/core-data/contracts/referentiel.openapi.yaml` | v1.0.0 | généré tel quel par `openapi-typescript` (`npm run contracts:generate`) |

Le contrat source est copié à l'identique dans `contracts/referentiel.openapi.yaml` ; il se
resynchronise avec `npm run contracts:sync` (clone local du monorepo ou téléchargement de la
branche `main`), puis `npm run contracts:generate` régénère les types.

À faire côté socle (demande aux équipes P1/P3) : publier `@estin/identity-core` et
`@estin/identity-web` (ou fournir un client npm/paquet git) pour remplacer cette copie par une
dépendance versionnée.

## Ce que le socle fournit et qui est utilisé ici

| Besoin | Service du socle | Utilisation dans la plateforme PFE |
|---|---|---|
| Connexion, rôles, session | P1 — Keycloak `realm estin` + `@estin/identity-web` / `@estin/identity-core` | `/connexion`, `/connexion/demarrer`, `/connexion/retour`, `/deconnexion`, `src/proxy.ts`, `src/lib/auth/guards.ts` |
| Rôles et jetons | P1 — `roles` (`student`, `teacher`, `administration`, `department-head`), claims `person_id`, `roles`, `department_id` | `roleFor()` mappe les rôles du socle vers `ADMIN` / `TEACHER` / `STUDENT` |
| Données de référence | P2 — API `/api/v1/core-data/…` (contrat v1.0.0) | `src/lib/estin/core-data/client.ts` + `src/lib/services/reference.ts` |
| Identifiants des personnes | P2 — `etu-0001`, `ens-0001`, `dep-0002`, `sal-c101`, `pro-2026-3cs-ia`, `grp-2026-3cs-ia-g1` | clés textuelles des tables du module PFE (aucune table locale d'étudiants, d'enseignants ni de salles) |

Document d'intégration : `docs/socle-estin.md`. Décision : `docs/adr/0010-integration-socle-estin.md`.
