#!/usr/bin/env node
/**
 * Calcule les métriques DORA à partir des tags Git et d'un journal d'incidents.
 * Aucune valeur n'est inventée : un sprint sans tag de déploiement affiche « — ».
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

function deployments() {
  let out = "";
  try {
    out = execSync(
      "git for-each-ref --sort=creatordate --format=%(refname:short)|%(creatordate:iso8601) refs/tags",
      { encoding: "utf8" },
    );
  } catch {
    return [];
  }
  return out
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [name, date] = line.split("|");
      return { name, date: new Date(date) };
    })
    .filter((tag) => /^(sprint-\d+|release-|v\d)/.test(tag.name));
}

function incidents() {
  const file = "docs/metrics/incidents.json";
  if (!existsSync(file)) return [];
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sprintOf(name) {
  const match = /^sprint-(\d+)/.exec(name);
  return match ? Number(match[1]) : null;
}

const tags = deployments();
const fails = incidents();
const sprints = new Map();

for (const tag of tags) {
  const sprint = sprintOf(tag.name);
  if (sprint === null) continue;
  const entry = sprints.get(sprint) ?? { deploys: 0, failed: 0, mttr: [] };
  entry.deploys += 1;
  sprints.set(sprint, entry);
}

for (const incident of fails) {
  if (!incident.sprint) continue;
  const entry = sprints.get(incident.sprint) ?? { deploys: 0, failed: 0, mttr: [] };
  entry.failed += 1;
  if (incident.startedAt && incident.resolvedAt) {
    const hours =
      (new Date(incident.resolvedAt) - new Date(incident.startedAt)) / 36e5;
    if (Number.isFinite(hours) && hours >= 0) entry.mttr.push(hours);
  }
  sprints.set(incident.sprint, entry);
}

const rows = [...sprints.entries()].sort((a, b) => a[0] - b[0]);
console.log("| Sprint | Déploiements | Échecs | Taux d'échec | MTTR moyen |");
console.log("|---|---|---|---|---|");
for (const [sprint, entry] of rows) {
  const rate =
    entry.deploys === 0 ? "—" : `${Math.round((entry.failed / entry.deploys) * 100)} %`;
  const mttr =
    entry.mttr.length === 0
      ? "—"
      : `${Math.round(entry.mttr.reduce((a, b) => a + b, 0) / entry.mttr.length)} h`;
  console.log(
    `| ${sprint} | ${entry.deploys} | ${entry.failed} | ${rate} | ${mttr} |`,
  );
}
if (rows.length === 0) {
  console.log("| — | 0 | 0 | — | — |");
  console.log("\nAucun tag de déploiement pour le moment.");
}
