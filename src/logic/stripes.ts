// Streifen-Anzeige: welche Farbe ist in dieser Runde dran? Nur ein Hinweis, von Hand korrigierbar.
import type { Pattern } from "../schema";
import { locate, type Cursor, type PlannedStep } from "./progress";

export const sectionKey = (sectionIndex: number, run: number) => `${sectionIndex}:${run}`;
/** Schlüssel für die gestrickten Runden eines „bis X cm“-Schritts. */
export const stepKey = (stepId: string, run: number) => `${stepId}:${run}`;

export interface Stripe {
  color: string;
  /** Fehlt, wenn der Schritt selbst eine Farbe vorgibt. */
  round?: number;
  rounds?: number;
}

export function stripeAt(
  pattern: Pattern,
  plan: PlannedStep[],
  current: Cursor,
  openRounds: Record<string, number> = {},
  offsets: Record<string, number> = {},
): Stripe | null {
  const { index, cursor } = locate(plan, current);
  const { step, sectionIndex } = plan[index];
  if (!pattern.stripe || !pattern.sections[sectionIndex].stripe) return null;

  const label = (id: string) => pattern.colors.find((c) => c.id === id)?.label ?? id;
  const fixed = step.rounds?.[cursor.roundInCycle].color ?? step.color;
  if (fixed) return { color: label(fixed) };

  // Alle Runden bis hierher zählen, in Abschnitten mit Streifen.
  let done = 0;
  let group = "";
  plan.slice(0, index + 1).forEach((p, i) => {
    const mode = pattern.sections[p.sectionIndex].stripe;
    if (!mode) return;
    const key = sectionKey(p.sectionIndex, p.run);
    if (key !== group) {
      group = key;
      if (mode === "restart") done = 0;
      done += offsets[key] ?? 0;
    }
    const s = p.step;
    if (i === index) {
      done +=
        s.kind === "cycle"
          ? cursor.cycleIndex * s.rounds!.length + cursor.roundInCycle
          : s.kind === "instruction"
            ? 0
            : cursor.roundInStep;
    } else {
      done +=
        s.kind === "rounds"
          ? s.count!
          : s.kind === "cycle"
            ? s.repeat! * s.rounds!.length
            : s.kind === "openEnded"
              ? (openRounds[stepKey(s.id, p.run)] ?? 0)
              : s.countsAsRound
                ? 1
                : 0;
    }
  });

  const stripes = pattern.stripe.pattern;
  const total = stripes.reduce((sum, s) => sum + s.rounds, 0);
  let left = ((done % total) + total) % total;
  const stripe = stripes.find((s) => {
    if (left < s.rounds) return true;
    left -= s.rounds;
    return false;
  })!;
  return { color: label(stripe.color), round: left + 1, rounds: stripe.rounds };
}
