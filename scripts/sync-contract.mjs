#!/usr/bin/env node
// Resynchronise le contrat du référentiel ESTIN (P2) depuis le monorepo du socle :
//   ESTIN_PLATEFORME_DIR=/chemin/vers/estin-plateforme npm run contracts:sync
// ou, à défaut, depuis la branche `main` de GitHub. Ensuite : npm run contracts:generate.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const CONTRACT_RELATIVE = "platform/core-data/contracts/referentiel.openapi.yaml";
const REMOTE_URL = `https://raw.githubusercontent.com/ESTIN-Developers/estin-plateforme/main/${CONTRACT_RELATIVE}`;
const TARGET = path.join(process.cwd(), "contracts", "referentiel.openapi.yaml");

function findLocalSource() {
  const candidates = [
    process.env.ESTIN_PLATEFORME_DIR,
    path.resolve(process.cwd(), "..", "estin-plateforme"),
    path.resolve(process.cwd(), "..", "ESTIN-plateforme"),
    path.resolve(process.cwd(), "platform"), // si un jour le module est dans le monorepo
  ].filter(Boolean);
  for (const base of candidates) {
    const file = base.endsWith(".yaml") ? base : path.join(base, CONTRACT_RELATIVE);
    if (existsSync(file)) return file;
  }
  return null;
}

async function main() {
  const local = findLocalSource();
  let content;
  let source;
  if (local) {
    content = readFileSync(local, "utf8");
    source = local;
  } else {
    const response = await fetch(REMOTE_URL);
    if (!response.ok) {
      throw new Error(
        `Contrat introuvable (${REMOTE_URL} → ${response.status}). Cloner estin-plateforme et définir ESTIN_PLATEFORME_DIR.`,
      );
    }
    content = await response.text();
    source = REMOTE_URL;
  }
  writeFileSync(TARGET, content, "utf8");
  const sha = createHash("sha256").update(content).digest("hex").slice(0, 16);
  console.log(`Contrat synchronisé depuis ${source}`);
  console.log(`→ ${TARGET} (${content.length} octets, sha256 ${sha}…)`);
  console.log("Régénérer les types : npm run contracts:generate");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
