import type { Pattern, Step, Value } from "../schema";
import { toNumber, valueForSize } from "./values";

export const PLACEHOLDER = /\{([^{}]*)\}/g;

export interface ResolvedRound {
  label?: string;
  text: string;
  side?: "rs" | "ws";
  color?: string;
}

export interface ResolvedStep {
  id: string;
  kind: Step["kind"];
  title?: string;
  label?: string;
  text?: string;
  intro?: string;
  side?: "rs" | "ws";
  color?: string;
  countsAsRound?: boolean;
  count?: number;
  repeat?: number;
  rounds?: ResolvedRound[];
  untilCm?: number;
  reminders?: { label: string; everyRounds: number; times: number }[];
  check?: { stitches: string; text?: string };
}

/** Setzt die Werte der Größe in einen Schritt ein. null = Schritt gilt für diese Größe nicht. */
export function resolveStep(step: Step, sizes: string[], size: string): ResolvedStep | null {
  const pick = (value: Value) => valueForSize(value, sizes, size);
  const count = step.kind === "rounds" ? toNumber(pick(step.count)) : undefined;
  const repeat = step.kind === "cycle" ? toNumber(pick(step.repeat)) : undefined;
  if (count === 0 || repeat === 0) return null;

  const fill = (template: string) =>
    template.replace(PLACEHOLDER, (whole, name: string) => {
      if (step.values && Object.hasOwn(step.values, name)) return String(pick(step.values[name]));
      if (name === "count" && count !== undefined) return String(count);
      if (name === "repeat" && repeat !== undefined) return String(repeat);
      return whole;
    });
  const optional = (template: string | undefined) =>
    template === undefined ? undefined : fill(template);

  const resolved: ResolvedStep = {
    id: step.id,
    kind: step.kind,
    title: optional(step.title),
    check: step.check && {
      stitches: String(pick(step.check.stitches)),
      text: optional(step.check.text),
    },
  };

  switch (step.kind) {
    case "instruction":
      return {
        ...resolved,
        text: fill(step.text),
        label: optional(step.label),
        side: step.side,
        color: step.color,
        countsAsRound: step.countsAsRound,
      };
    case "rounds":
      return { ...resolved, text: fill(step.text), count, color: step.color };
    case "cycle":
      return {
        ...resolved,
        intro: optional(step.intro),
        repeat,
        rounds: step.rounds.map((round) => ({
          ...round,
          label: optional(round.label),
          text: fill(round.text),
        })),
      };
    case "openEnded":
      return {
        ...resolved,
        text: fill(step.text),
        untilCm: toNumber(pick(step.untilCm)),
        reminders: step.reminders.map((reminder) => ({
          label: reminder.label,
          everyRounds: toNumber(pick(reminder.everyRounds)),
          times: toNumber(pick(reminder.times)),
        })),
      };
  }
}

export interface StepPosition {
  sectionIndex: number;
  run: number;
  step: ResolvedStep;
}

/** Erster Schritt, der für diese Größe sichtbar ist. */
export function firstStep(pattern: Pattern, size: string): StepPosition | null {
  for (const [sectionIndex, section] of pattern.sections.entries()) {
    for (const step of section.steps) {
      const resolved = resolveStep(step, pattern.sizes, size);
      if (resolved) return { sectionIndex, run: 0, step: resolved };
    }
  }
  return null;
}
