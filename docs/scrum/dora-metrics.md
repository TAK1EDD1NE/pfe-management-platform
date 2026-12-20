# Métriques DORA — PFE ESTIN

Deux métriques sont suivies à chaque revue de sprint, comme exigé par le module :
**fréquence de déploiement** et **taux d'échec des changements**. Le temps de
rétablissement et le délai de livraison sont relevés lorsqu'ils sont mesurables.

## Méthode

- Source des déploiements : tags `sprint-*` / `release-*` et exécutions du job
  `deploy` du workflow CI.
- Source des échecs : exécutions en erreur du job `deploy` et incidents consignés
  dans `docs/metrics/incidents.json`.
- Calcul : `scripts/dora.mjs` produit le tableau ci-dessous à partir de l'historique
  Git et du fichier d'incidents.

```bash
node scripts/dora.mjs
```

## Relevé

| Sprint | Déploiements | Fréquence | Changements échoués | Taux d'échec | MTTR |
|---|---|---|---|---|---|
| Sprint 1 | 0 (pas encore de production) | — | 0 | — | — |
| Sprint 2 | 0 (démonstration locale, stockage disque) | — | 0 | — | — |
| Sprint 3 | 1 (tag `sprint-3`) | 1 / sprint | 0 | 0 % | — |

> Les valeurs sont mises à jour à chaque revue de sprint et reportées dans le
> compte rendu correspondant. Aucune valeur n'est estimée : un sprint sans
> déploiement affiche « — ».
