// Sicherung: alles vom Gerät als ein Text, und wieder zurück.
import { z } from "zod";
import { patternSchema, type Pattern } from "../schema";
import type { Project } from "../store";
import type { Counter } from "./counter";
import { planSteps } from "./progress";

export interface Data {
  patterns: Pattern[];
  projects: Project[];
  counters: Counter[];
}

const whole = z.number().int().nonnegative();
const cursor = z.object({
  sectionIndex: whole,
  run: whole,
  stepId: z.string(),
  roundInStep: whole,
  cycleIndex: whole,
  roundInCycle: whole,
});
const project = z.object({
  id: z.string().min(1),
  patternId: z.string(),
  patternContentVersion: z.number(),
  size: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  cursor,
  history: z.array(cursor),
  done: z.boolean(),
  openRounds: z.record(z.string(), whole).optional(),
  stripeOffsets: z.record(z.string(), z.number().int()).optional(),
});
const counter = z.object({
  id: z.string().min(1),
  name: z.string(),
  value: whole,
  goal: z.number().int().positive().optional(),
  history: z.array(whole),
});
const backup = z.object({
  app: z.literal("strickapp3000"),
  backupVersion: z.literal(1),
  createdAt: z.string(),
  patterns: z.array(z.unknown()),
  projects: z.array(project),
  counters: z.array(counter),
});

export function createBackup({ patterns, projects, counters }: Data, now = new Date()): string {
  return JSON.stringify({
    app: "strickapp3000",
    backupVersion: 1,
    createdAt: now.toISOString(),
    patterns,
    projects,
    counters,
  });
}

export type ReadResult =
  | { ok: true; data: Data; createdAt: string; merged: Data }
  | { ok: false; error: string };

const DAMAGED = "Der Text ist unvollständig oder beschädigt. Kopiere die ganze Sicherung noch einmal.";

/** Gleiche Kennung: der Eintrag aus der Sicherung gewinnt. Alles andere bleibt. */
function mergeById<T extends { id: string }>(current: T[], saved: T[], pick: (a: T, b: T) => T = (_, b) => b): T[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of saved) {
    const old = byId.get(item.id);
    byId.set(item.id, old ? pick(old, item) : item);
  }
  return [...byId.values()];
}

export function readBackup(input: string, current: Data): ReadResult {
  const fail = (error: string): ReadResult => ({ ok: false, error });
  if (!input.trim()) return fail("Das Feld ist leer. Füge zuerst deine Sicherung ein.");

  // Sätze davor oder danach (zum Beispiel aus den Notizen) stören nicht.
  let json: unknown;
  try {
    json = JSON.parse(input.slice(input.indexOf("{"), input.lastIndexOf("}") + 1));
  } catch {
    return fail(DAMAGED);
  }
  const parsed = backup.safeParse(json);
  if (!parsed.success) return fail("Das ist keine Sicherung aus dieser App.");

  const patterns: Pattern[] = [];
  for (const raw of parsed.data.patterns) {
    // Bewusst nur der Aufbau: Eine später strengere Prüfung darf keine alte Sicherung wertlos machen.
    const result = patternSchema.safeParse(raw);
    if (!result.success || result.data.sizes.some((size) => planSteps(result.data, size).length === 0)) {
      return fail("Eine Anleitung in der Sicherung ist beschädigt. Bitte Fidel Bescheid geben.");
    }
    patterns.push(result.data);
  }
  const data: Data = { patterns, projects: parsed.data.projects, counters: parsed.data.counters };
  const merged: Data = {
    // Bei Anleitungen zählt die neuere Fassung, damit eine alte Sicherung keine Korrektur zurückdreht.
    patterns: mergeById(current.patterns, data.patterns, (a, b) => (a.contentVersion > b.contentVersion ? a : b)),
    projects: mergeById(current.projects, data.projects),
    counters: mergeById(current.counters, data.counters),
  };
  const broken = merged.projects.some(
    (p) => !merged.patterns.find((pattern) => pattern.id === p.patternId)?.sizes.includes(p.size),
  );
  if (broken) return fail("Zu einem Projekt fehlt die passende Anleitung. Bitte Fidel Bescheid geben.");
  return { ok: true, data, createdAt: parsed.data.createdAt, merged };
}
