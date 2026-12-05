// Wo Caro gerade ist, was als Nächstes kommt und wie viel geschafft ist.
import type { Pattern } from "../schema";
import { resolveStep, type ResolvedStep } from "./resolve";

export interface Cursor {
  sectionIndex: number;
  run: number;
  stepId: string;
  roundInStep: number;
  cycleIndex: number;
  roundInCycle: number;
}

export interface PlannedStep {
  sectionIndex: number;
  run: number;
  step: ResolvedStep;
}

/** Alle sichtbaren Schritte einer Größe in Strick-Reihenfolge. Abschnitte mit times kommen mehrfach. */
export function planSteps(pattern: Pattern, size: string): PlannedStep[] {
  return pattern.sections.flatMap((section, sectionIndex) =>
    Array.from({ length: section.times ?? 1 }, (_, run) =>
      section.steps.flatMap((raw) => {
        const step = resolveStep(raw, pattern.sizes, size);
        return step ? [{ sectionIndex, run, step }] : [];
      }),
    ).flat(),
  );
}

/** Wie oft in diesem Schritt getippt wird, bis er fertig ist. */
export function units(step: ResolvedStep): number {
  if (step.kind === "rounds") return step.count!;
  if (step.kind === "cycle") return step.repeat! * step.rounds!.length;
  return 1;
}

export function cursorAt({ sectionIndex, run, step }: PlannedStep): Cursor {
  return { sectionIndex, run, stepId: step.id, roundInStep: 0, cycleIndex: 0, roundInCycle: 0 };
}

/**
 * Findet den Cursor im Plan. Wurde die Anleitung ersetzt, bleibt der Stand über die Schritt-ID
 * erhalten. Gibt es die ID nicht mehr, geht es am Anfang des Abschnitts weiter.
 */
export function locate(plan: PlannedStep[], cursor: Cursor): { index: number; cursor: Cursor } {
  let index = plan.findIndex((p) => p.step.id === cursor.stepId && p.run === cursor.run);
  if (index === -1) index = plan.findIndex((p) => p.step.id === cursor.stepId);
  if (index === -1) {
    // Erst derselbe Durchgang (Ärmel 2 bleibt Ärmel 2), dann derselbe oder nächste Abschnitt.
    index = plan.findIndex((p) => p.sectionIndex === cursor.sectionIndex && p.run === cursor.run);
    if (index === -1) index = plan.findIndex((p) => p.sectionIndex >= cursor.sectionIndex);
    // Die neue Fassung ist kürzer: an den Anfang ihres letzten Abschnitts.
    if (index === -1) {
      index = plan.findIndex((p) => p.sectionIndex === plan.at(-1)!.sectionIndex);
    }
    return { index, cursor: cursorAt(plan[index]) };
  }
  // Eine neue Fassung kann weniger Runden haben als die alte.
  const { step, sectionIndex, run } = plan[index];
  const clamp = (value: number, count = 1) => Math.min(value, count - 1);
  return {
    index,
    cursor: {
      sectionIndex,
      run,
      stepId: step.id,
      roundInStep: clamp(cursor.roundInStep, step.count),
      cycleIndex: clamp(cursor.cycleIndex, step.repeat),
      roundInCycle: clamp(cursor.roundInCycle, step.rounds?.length),
    },
  };
}

/** Der Cursor nach einem Tipp auf den Hauptknopf. null = die Anleitung ist fertig. */
export function advance(plan: PlannedStep[], current: Cursor): Cursor | null {
  const { index, cursor } = locate(plan, current);
  const { step } = plan[index];
  if (step.kind === "rounds" && cursor.roundInStep + 1 < step.count!) {
    return { ...cursor, roundInStep: cursor.roundInStep + 1 };
  }
  if (step.kind === "cycle") {
    if (cursor.roundInCycle + 1 < step.rounds!.length) {
      return { ...cursor, roundInCycle: cursor.roundInCycle + 1 };
    }
    if (cursor.cycleIndex + 1 < step.repeat!) {
      return { ...cursor, cycleIndex: cursor.cycleIndex + 1, roundInCycle: 0 };
    }
  }
  return index + 1 < plan.length ? cursorAt(plan[index + 1]) : null;
}

/** Geschafft in Prozent. 100 erst, wenn alles fertig ist. */
export function percent(plan: PlannedStep[], current: Cursor, done: boolean): number {
  if (done) return 100;
  const { index, cursor } = locate(plan, current);
  const sum = (list: PlannedStep[]) => list.reduce((total, p) => total + units(p.step), 0);
  const { step } = plan[index];
  const inStep =
    step.kind === "cycle"
      ? cursor.cycleIndex * step.rounds!.length + cursor.roundInCycle
      : cursor.roundInStep;
  return Math.floor((100 * (sum(plan.slice(0, index)) + inStep)) / sum(plan));
}
