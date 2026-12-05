// Setzt das Format aus docs/claude-projekt-anweisung.md um.
// Hier steht nur der Aufbau. Prüfungen, die die Größen brauchen, stehen in logic/validate.ts.
import { z } from "zod";

export const SCHEMA_VERSION = 1;

const scalar = z.union([z.number(), z.string(), z.null()]);
const value = z.union([scalar, z.record(z.string(), scalar)]);
const text = z.string().min(1);

const check = z.strictObject({ stitches: value, text: z.string().optional() });

const stepBase = {
  id: text,
  title: z.string().optional(),
  values: z.record(z.string(), value).optional(),
  check: check.optional(),
};

const side = z.enum(["rs", "ws"]);

const step = z.discriminatedUnion("kind", [
  z.strictObject({
    ...stepBase,
    kind: z.literal("instruction"),
    text,
    label: z.string().optional(),
    side: side.optional(),
    color: z.string().optional(),
    countsAsRound: z.boolean().optional(),
  }),
  z.strictObject({
    ...stepBase,
    kind: z.literal("rounds"),
    count: value,
    text,
    color: z.string().optional(),
  }),
  z.strictObject({
    ...stepBase,
    kind: z.literal("cycle"),
    intro: z.string().optional(),
    rounds: z
      .array(
        z.strictObject({
          label: z.string().optional(),
          text,
          side: side.optional(),
          color: z.string().optional(),
        }),
      )
      .min(1),
    repeat: value,
  }),
  z.strictObject({
    ...stepBase,
    kind: z.literal("openEnded"),
    text,
    untilCm: value,
    reminders: z
      .array(z.strictObject({ label: text, everyRounds: value, times: value }))
      .default([]),
  }),
]);

const section = z.object({
  id: text,
  title: text,
  intro: z.string().optional(),
  times: z.number().int().positive().optional(),
  timesLabels: z.array(z.string()).optional(),
  stripe: z.enum(["restart", "continue"]).optional(),
  steps: z.array(step).min(1),
});

const measure = z.object({ label: text, unit: z.string(), values: value });

export const patternSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  contentVersion: z.number().int().positive(),
  id: text,
  title: text,
  designer: z.string().optional(),
  craft: z.string().optional(),
  language: z.string().optional(),
  sizes: z.array(text).min(1),
  colors: z.array(z.object({ id: text, label: text })).default([]),
  stripe: z
    .object({
      pattern: z.array(z.object({ color: text, rounds: z.number().int().positive() })).min(1),
    })
    .optional(),
  overview: z.object({
    summary: z.string(),
    measurements: z.array(measure).default([]),
    fit: measure.optional(),
    gauge: z.string().optional(),
    needles: z.array(z.string()).default([]),
    materials: z
      .array(
        z.object({
          color: z.string().optional(),
          label: text,
          yarn: z.string().optional(),
          unit: z.string(),
          values: value,
        }),
      )
      .default([]),
    notes: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
  }),
  sections: z.array(section).min(1),
  open: z.array(z.object({ id: text, text })).default([]),
});

export type Pattern = z.infer<typeof patternSchema>;
export type Section = Pattern["sections"][number];
export type Step = Section["steps"][number];
export type Value = z.infer<typeof value>;
export type Scalar = z.infer<typeof scalar>;
