import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

// Ab Phase 1 prüft dieses Skript gegen das Zod-Schema aus src/schema.ts.
// Bis dahin nur: ist es gültiges JSON.

function pruefeDatei(pfad: string): boolean {
  try {
    JSON.parse(readFileSync(pfad, "utf8"));
    console.log(`OK   ${pfad}`);
    return true;
  } catch (fehler) {
    console.error(`FEHLER ${pfad}`);
    console.error(`  ${(fehler as Error).message}`);
    return false;
  }
}

let alleOk = true;

alleOk = pruefeDatei("docs/beispiel-anleitung.json") && alleOk;

const localDir = "local";
if (existsSync(localDir)) {
  const dateien = readdirSync(localDir).filter((name) => name.endsWith(".json"));
  for (const datei of dateien) {
    alleOk = pruefeDatei(join(localDir, datei)) && alleOk;
  }
}

if (!alleOk) {
  process.exit(1);
}
