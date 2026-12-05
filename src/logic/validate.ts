// Prüft eine Anleitung. Alle Meldungen sind für Caro bestimmt: deutsch, mit Ort, kurz.
import type { z } from "zod";
import { patternSchema, SCHEMA_VERSION, type Pattern, type Step, type Value } from "../schema";
import { planSteps } from "./progress";
import { PLACEHOLDER } from "./resolve";
import { isWholeNumber, toNumber, valueForSize, valueProblem } from "./values";

export type CheckResult = { ok: true; pattern: Pattern } | { ok: false; errors: string[] };

export const WRONG_VERSION =
  "Diese Anleitung passt nicht zur App-Version, bitte Fidel Bescheid geben.";

export function checkPattern(data: unknown): CheckResult {
  if (!isObject(data) || !("sections" in data || "schemaVersion" in data)) {
    return { ok: false, errors: ["Das ist keine Anleitung. Kopiere den ganzen Block aus Claude."] };
  }
  if (data.schemaVersion !== SCHEMA_VERSION) return { ok: false, errors: [WRONG_VERSION] };

  const parsed = patternSchema.safeParse(data);
  if (!parsed.success) {
    const messages = parsed.error.issues.map((issue) => describeIssue(issue, data));
    return { ok: false, errors: [...new Set(messages)] };
  }
  const errors = checkContent(parsed.data);
  return errors.length > 0 ? { ok: false, errors: [...new Set(errors)] } : { ok: true, pattern: parsed.data };
}

function isObject(data: unknown): data is Record<string, unknown> {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}

/** Macht aus einem Pfad wie sections.0.steps.2.repeat einen Ort wie "Schritt y-raglan, Feld repeat". */
function describeIssue(issue: z.core.$ZodIssue, data: unknown): string {
  let node: unknown = data;
  let place = "";
  let rest: string[] = [];
  let list = "";
  let missing = false;
  for (const key of issue.path) {
    missing = !isObject(node) && !Array.isArray(node) ? true : !(key in (node as object));
    node = (node as Record<PropertyKey, unknown> | undefined)?.[key];
    if (typeof key === "number" && (list === "sections" || list === "steps")) {
      const id = isObject(node) && typeof node.id === "string" ? node.id : `Nr. ${key + 1}`;
      place = `${list === "steps" ? "Schritt" : "Abschnitt"} ${id}`;
      rest = [];
    } else {
      rest.push(typeof key === "number" ? String(key + 1) : String(key));
    }
    list = String(key);
  }
  // "steps" vor einem Schritt ist schon im Ort enthalten, am Ende des Pfads ist es das Feld selbst.
  const field = rest.join(" › ");
  const where = [place, field && `Feld ${field}`].filter(Boolean).join(", ") || "Anleitung";

  if (issue.code === "unrecognized_keys") return `${where}: unbekanntes Feld ${issue.keys.join(", ")}`;
  if (rest.at(-1) === "kind") return `${where}: unbekannte Schrittart`;
  if (missing) return `${where}: fehlt`;
  if (issue.code === "too_small") return `${where}: ist leer oder zu klein`;
  return `${where}: hat die falsche Form`;
}

function duplicates(list: string[]): string[] {
  return [...new Set(list.filter((item, index) => list.indexOf(item) !== index))];
}

function checkContent(pattern: Pattern): string[] {
  const errors: string[] = [];
  const { sizes, overview } = pattern;
  const colorIds = pattern.colors.map((color) => color.id);

  const checkColor = (where: string, color: string | undefined) => {
    if (color !== undefined && !colorIds.includes(color)) {
      errors.push(`${where}: unbekannte Farbe „${color}“`);
    }
  };
  const checkValue = (where: string, value: Value): boolean => {
    const problem = valueProblem(value, sizes);
    if (problem) errors.push(`${where}: ${problem}`);
    return !problem;
  };

  for (const size of duplicates(sizes)) errors.push(`Feld sizes: Größe ${size} steht doppelt da`);
  for (const id of duplicates(pattern.sections.map((s) => s.id))) {
    errors.push(`Abschnitt ${id}: Kennung doppelt vergeben`);
  }
  for (const id of duplicates(pattern.sections.flatMap((s) => s.steps.map((step) => step.id)))) {
    errors.push(`Schritt ${id}: Kennung doppelt vergeben`);
  }

  overview.measurements.forEach((m) => checkValue(`Überblick, Maß „${m.label}“`, m.values));
  if (overview.fit) checkValue("Überblick, Feld fit", overview.fit.values);
  overview.materials.forEach((m) => {
    checkValue(`Überblick, Material „${m.label}“`, m.values);
    checkColor(`Überblick, Material „${m.label}“`, m.color);
  });
  pattern.stripe?.pattern.forEach((stripe) => checkColor("Streifenmuster", stripe.color));

  for (const section of pattern.sections) {
    const where = `Abschnitt ${section.id}`;
    for (const template of [section.title, section.intro ?? ""]) {
      for (const [whole] of template.matchAll(PLACEHOLDER)) {
        errors.push(`${where}: Platzhalter ${whole} geht nur in einem Schritt`);
      }
    }
    if (section.timesLabels && section.timesLabels.length !== (section.times ?? 1)) {
      errors.push(
        `${where}, Feld timesLabels: ${section.timesLabels.length} Namen gefunden, ${section.times ?? 1} erwartet`,
      );
    }
    for (const step of section.steps) checkStep(step);
  }

  if (errors.length === 0) {
    for (const size of sizes) {
      if (planSteps(pattern, size).length === 0) errors.push(`Für Größe ${size} gibt es keinen Schritt`);
    }
  }

  function checkStep(step: Step) {
    const where = `Schritt ${step.id}`;
    let valuesOk = true;
    for (const [name, value] of Object.entries(step.values ?? {})) {
      valuesOk = checkValue(`${where}, Feld ${name}`, value) && valuesOk;
    }

    const checkNumber = (field: string, value: Value, whole: boolean, positive = false) => {
      if (!checkValue(`${where}, Feld ${field}`, value)) return false;
      const bad = sizes.find((size) => {
        const scalar = valueForSize(value, sizes, size);
        if (positive && !(toNumber(scalar) > 0)) return true;
        return whole ? !isWholeNumber(scalar) : !(toNumber(scalar) >= 0);
      });
      if (bad) errors.push(`${where}, Feld ${field}: bei Größe ${bad} keine gültige Zahl`);
      return !bad;
    };

    let amount: Value | undefined;
    let amountName = "";
    const templates: (string | undefined)[] = [step.title, step.check?.text];

    if (step.check) checkValue(`${where}, Feld check`, step.check.stitches);
    switch (step.kind) {
      case "instruction":
        templates.push(step.text, step.label);
        checkColor(where, step.color);
        break;
      case "rounds":
        templates.push(step.text);
        checkColor(where, step.color);
        if (checkNumber("count", step.count, true)) amount = step.count;
        else valuesOk = false;
        amountName = "count";
        break;
      case "cycle":
        templates.push(step.intro);
        for (const round of step.rounds) {
          templates.push(round.text, round.label);
          checkColor(where, round.color);
        }
        if (checkNumber("repeat", step.repeat, true)) amount = step.repeat;
        else valuesOk = false;
        amountName = "repeat";
        break;
      case "openEnded":
        templates.push(step.text);
        checkNumber("untilCm", step.untilCm, false, true);
        for (const reminder of step.reminders) {
          checkNumber("everyRounds", reminder.everyRounds, true, true);
          checkNumber("times", reminder.times, true);
          templates.push(reminder.label);
        }
        break;
    }

    const names = new Set(
      templates.flatMap((t) => [...(t ?? "").matchAll(PLACEHOLDER)].map((match) => match[1])),
    );
    for (const name of names) {
      if (name !== amountName && !Object.hasOwn(step.values ?? {}, name)) {
        errors.push(`${where}: unbekannter Platzhalter {${name}}`);
      }
    }

    if (!valuesOk) return;
    // Eine Lücke (null) darf nur dort stehen, wo der Schritt ausgeblendet ist.
    const shown = sizes.filter(
      (size) => amount === undefined || toNumber(valueForSize(amount, sizes, size)) > 0,
    );
    const used: [string, Value][] = Object.entries(step.values ?? {}).filter(([n]) => names.has(n));
    if (step.check) used.push(["check", step.check.stitches]);
    for (const [name, value] of used) {
      const gap = shown.find((size) => valueForSize(value, sizes, size) === null);
      if (gap) errors.push(`${where}, Feld ${name}: Wert für Größe ${gap} fehlt`);
    }
  }

  return errors;
}
