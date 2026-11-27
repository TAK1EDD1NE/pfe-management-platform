import { rmSync } from "node:fs";
import path from "node:path";

const target = path.resolve(".data", "e2e");
rmSync(target, { recursive: true, force: true });
console.log("Base E2E réinitialisée :", target);
