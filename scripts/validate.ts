import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { importPattern } from "../src/logic/import.ts";

function pruefeDatei(pfad: string): boolean {
  const ergebnis = importPattern(readFileSync(pfad, "utf8"));
  if (ergebnis.ok) {
    console.log(`OK     ${pfad}`);
    return true;
  }
  console.error(`FEHLER ${pfad}`);
  for (const meldung of ergebnis.errors) console.error(`  ${meldung}`);
  return false;
}

const dateien = ["docs/beispiel-anleitung.json"];
if (existsSync("local")) {
  dateien.push(
    ...readdirSync("local")
      .filter((name) => name.endsWith(".json"))
      .map((name) => join("local", name)),
  );
}

if (dateien.map(pruefeDatei).includes(false)) process.exit(1);
