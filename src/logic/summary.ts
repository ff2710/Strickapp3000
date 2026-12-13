// Was die Projektübersicht über ein Projekt sagt: wo Caro steht und wann sie zuletzt dran war.
import type { Pattern } from "../schema";
import { locate, planSteps, percent, type Cursor } from "./progress";

export function summarize(pattern: Pattern, project: { size: string; cursor: Cursor; done: boolean }) {
  const plan = planSteps(pattern, project.size);
  const { index, cursor } = locate(plan, project.cursor);
  const { step, sectionIndex, run } = plan[index];
  const section = pattern.sections[sectionIndex];
  const round = step.rounds?.[cursor.roundInCycle];
  const unit = (round?.side ?? step.side) ? "Reihe" : "Runde";

  const counter =
    step.kind === "cycle"
      ? `Zyklus ${cursor.cycleIndex + 1} von ${step.repeat}, ${unit} ${cursor.roundInCycle + 1} von ${step.rounds!.length}`
      : step.kind === "rounds"
        ? `${unit} ${cursor.roundInStep + 1} von ${step.count}`
        : step.kind === "openEnded"
          ? `${unit} ${cursor.roundInStep + 1}`
          : null;

  return {
    percent: percent(plan, project.cursor, project.done),
    section: section.timesLabels?.[run] ?? section.title,
    /** Schrittname und Zähler, je eine Zeile. Fehlt eines, fällt die Zeile weg. */
    detail: [step.title, counter].filter((line): line is string => Boolean(line)),
  };
}

/** „Heute“, „Gestern“, „Vor 3 Tagen“ oder das Datum. Gezählt werden Kalendertage. */
export function lastActive(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = (day(now) - day(date)) / 86_400_000;
  if (days <= 0) return "Heute";
  if (days === 1) return "Gestern";
  if (days < 7) return `Vor ${days} Tagen`;
  return date.toLocaleDateString("de-DE", {
    day: "numeric",
    month: "long",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}
