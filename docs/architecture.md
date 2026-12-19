# Architecture — PFE ESTIN

## Vue d'ensemble

```
Navigateur
   │ HTTPS
   ▼
Next.js 16 (App Router) ──────────────┐
   │ routes et actions serveur        │
   ▼                                  │
Règles métier pures (src/lib/domain)  │  validation Zod
   │                                  │
   ▼                                  │
Services transactionnels ◄────────────┘
   │        │            │
   │        │            └── Notifications (table notifications)
   │        └─────────────── Journal d'audit (table audit_logs)
   ▼
PostgreSQL (Drizzle)          Stockage documents
   Neon en production          Vercel Blob privé en production
   PGlite en local/CI          disque local en développement/CI
```

## Composants

| Composant | Rôle | Emplacement |
|---|---|---|
| Interface web | Espaces administration, enseignant, étudiant | `src/app/(admin|enseignant|etudiant)` |
| API interne | Dépôt/téléchargement de documents, exports, rapport de soutenance | `src/app/api` |
| Domaine | Règles pures : sujets, candidatures, dossiers, soutenances | `src/lib/domain` |
| Services | Orchestration base + audit + notifications dans une transaction | `src/lib/services` |
| Accès aux données | Schéma, connexion, migrations, seed | `src/lib/db` |
| Stockage | Interface unique, adaptateurs disque/Vercel Blob | `src/lib/storage` |
| Sécurité | Sessions signées, rôles, limitation de tentatives | `src/lib/auth` |

## Flux principaux

1. **Sujet** : brouillon (enseignant) → soumission → décision (administration) →
   publication → candidatures.
2. **Affectation** : candidature (étudiant) → acceptation (enseignant) → affectation
   unique → refus des autres candidatures en attente.
3. **Dossier** : autorisation (encadrant) + mémoire + plagiat (étudiant) → complétude.
4. **Soutenance** : dossier complet → programmation (administration) → contrôle des
   conflits → dépôt du rapport (président ou administration) → consultation étudiante.

## Décisions structurantes

- Les règles métier ne dépendent d'aucune I/O : elles sont testables en quelques
  millisecondes et réutilisées par les services.
- Les écritures sensibles (décision, affectation, dépôt, programmation) sont
  transactionnelles avec l'audit et les notifications.
- Un seul accès base (`getDb`) et un seul accès stockage (`getStorage`) pour éviter
  les chemins divergents entre local, CI et production.
- Les documents ne sont jamais exposés par URL publique : la route de téléchargement
  vérifie la session et le lien avec le projet avant de servir le fichier.
