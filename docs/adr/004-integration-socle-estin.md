# ADR-004 — Intégration du socle ESTIN (identité P1 et référentiel P2)

- **Statut** : Accepté (module Scrum, équipe PFE)
- **Date** : 2026-12-23
- **Décideurs** : équipe PFE (5 étudiants)
- **Contexte** : le socle partagé `ESTIN-Developers/estin-plateforme` fournit l'identité
  (Keycloak, rôles, session) et le référentiel (étudiants, enseignants, départements,
  promotions, groupes, salles). Le principe imposé par le professeur est de ne pas
  reconstruire ce qui existe.

## Décision

1. **Rester dans le dépôt pfe-platform** et consommer le socle par ses contrats et services,
   plutôt que de recréer le module dans `modules/pfe/` du monorepo : le gabarit P3 suppose un
   backend NestJS et des pages React branchées dans la coque, alors que la plateforme PFE
   existante (3 sprints livrés : Next.js App Router, Drizzle, actions serveur, 79 tests) ne
   peut pas être portée sans une réécriture complète. Le branchement dans le monorepo reste
   possible plus tard (le module n'expose que des identifiants du socle).
2. **Identité via Keycloak (P1)** : le code de `@estin/identity-core` 0.1.0 et
   `@estin/identity-web` 0.2.0 est repris dans `src/lib/estin/identity/` (paquets privés non
   publiés). Aucune table de comptes, aucun mot de passe, aucune session maison. Les rôles du
   socle sont mappés vers les rôles applicatifs (`administration`→`ADMIN`,
   `teacher`/`department-head`→`TEACHER`, `student`→`STUDENT`), un compte sans rôle est
   refusé (« fermé par défaut »), et le proxy Next applique `/admin/*`, `/enseignant/*`,
   `/etudiant/*`.
3. **Référentiel via l'API P2** (`/api/v1/core-data/…`) : contrat copié
   (`contracts/referentiel.openapi.yaml`, v1.0.0), types générés par `openapi-typescript`,
   client typé `src/lib/estin/core-data/`. Les tables `users`, `student_profiles`,
   `teacher_profiles`, `formations`, `specialities`, `groups`, `rooms` sont supprimées ; les
   tables du module stockent les identifiants textuels (`etu-0083`, `ens-0010`, `sal-b101`…).
4. **Résolution des libellés côté module** : les noms d'étudiants, d'enseignants, de
   départements, promotions et groupes sont lus dans le référentiel à l'affichage ; aucune
   copie n'est conservée en base.

## Conséquences

- Positives : plus de comptes ni de mots de passe à gérer ; identifiants et jeu de données
  uniques avec les autres modules ; rôles alignés sur le format de jeton P1 ; le contrat P2 et
  ses types remplacent des types écrits à la main.
- Négatives : la plateforme dépend de services du socle pour se connecter et afficher les
  écrans concernés ; les paquets d'identité sont copiés tant qu'ils ne sont pas publiés ;
  les notions « formation/spécialité » deviennent département/promotion/groupe ; le
  déploiement Vercel exige une URI de retour dans le realm et une API P2 joignable.
- Reportés : services `notifications` et `fichiers` du contrat P2 (non déployés), branchement
  du module dans la coque P3, publication npm des paquets P1.

## Alternatives écartées

- **Porter l'application dans `modules/pfe/`** : réécriture backend NestJS + pages React,
  incompatible avec le délai du sprint.
- **Garder la connexion locale** : contraire à la consigne et au principe « une seule source
  de vérité » pour les personnes.
- **Copier le jeu de données P2 dans une base locale** : viole la règle « ne stocker que les
  identifiants » et crée une seconde source de vérité.
