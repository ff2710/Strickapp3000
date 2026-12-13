// Alles liegt nur auf diesem Gerät (localStorage).
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Data } from "./logic/backup";
import { sectionKey, stepKey } from "./logic/stripes";
import { changeValue, nextName, undoValue, type Counter } from "./logic/counter";
import { isUnstarted } from "./logic/navigation";
import { advance, cursorAt, leaveStep, locate, planSteps, sectionStart, type Cursor } from "./logic/progress";
import type { Pattern } from "./schema";

export interface Project {
  id: string;
  patternId: string;
  patternContentVersion: number;
  size: string;
  createdAt: string;
  updatedAt: string;
  cursor: Cursor;
  history: Cursor[];
  done: boolean;
  /** Gestrickte Runden verlassener „bis X cm“-Schritte, für die Streifen-Anzeige. */
  openRounds?: Record<string, number>;
  /** Handkorrektur der Streifen-Anzeige je Abschnittsdurchgang. */
  stripeOffsets?: Record<string, number>;
}

const HISTORY_LIMIT = 200;

interface State {
  patterns: Pattern[];
  projects: Project[];
  counters: Counter[];
  addCounter: () => string;
  editCounter: (counterId: string, changes: Partial<Pick<Counter, "name" | "goal">>) => void;
  /** Zählt um delta weiter. 0 ist die Untergrenze. */
  count: (counterId: string, delta: number) => void;
  resetCounter: (counterId: string) => void;
  undoCounter: (counterId: string) => void;
  removeCounter: (counterId: string) => void;
  savePattern: (pattern: Pattern) => void;
  removePattern: (patternId: string) => void;
  createProject: (pattern: Pattern, size: string) => string;
  removeProject: (projectId: string) => void;
  /** Verschiebt die Streifen-Anzeige um delta Runden. */
  shiftStripe: (projectId: string, sectionIndex: number, run: number, delta: number) => void;
  restore: (data: Data) => void;
  /** Größe (oder Anleitung) eines Projekts ändern. Geht nur, solange nichts gestrickt ist. */
  configureProject: (projectId: string, pattern: Pattern, size: string) => void;
  completeUnit: (projectId: string) => void;
  finishStep: (projectId: string) => void;
  jumpToSection: (projectId: string, sectionIndex: number, run: number) => void;
  undo: (projectId: string) => void;
}

/** Führt eine Änderung aus. Passt sie nicht in den Speicher, wird sie zurückgenommen. */
export function trySave(change: () => void): boolean {
  const { patterns, projects, counters } = useStore.getState();
  try {
    change();
    return true;
  } catch {
    try {
      useStore.setState({ patterns, projects, counters });
    } catch {
      // Der alte Stand liegt noch im Speicher, nur das erneute Schreiben ging nicht.
    }
    return false;
  }
}

// Kein crypto.randomUUID: das fehlt beim Testen über http im WLAN.
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const change = (counters: Counter[], id: string, to: (counter: Counter) => Counter) => ({
  counters: counters.map((counter) => (counter.id === id ? to(counter) : counter)),
});

type Mover = (plan: ReturnType<typeof planSteps>, current: Cursor) => Cursor | null | undefined;

/**
 * Setzt den Cursor eines Projekts weiter und merkt den alten Stand zum Rückgängigmachen.
 * null von move = Anleitung fertig, undefined = nichts tun.
 */
function move(state: Pick<State, "patterns" | "projects">, projectId: string, step: Mover) {
  return {
    projects: state.projects.map((project) => {
      const pattern = state.patterns.find((p) => p.id === project.patternId);
      if (project.id !== projectId || !pattern) return project;
      const plan = planSteps(pattern, project.size);
      const current = locate(plan, project.cursor).cursor;
      // Ist das Projekt fertig, ist nur noch Rückgängig möglich (nicht aber ein Sprung).
      const next = project.done ? undefined : step(plan, current);
      if (next === undefined) return project;
      // Beim Verlassen eines „bis X cm“-Schritts die gestrickten Runden merken.
      const openRounds =
        plan[locate(plan, current).index].step.kind === "openEnded" &&
        (next?.stepId !== current.stepId || next.run !== current.run)
          ? { ...project.openRounds, [stepKey(current.stepId, current.run)]: current.roundInStep }
          : project.openRounds;
      return {
        ...project,
        openRounds,
        patternContentVersion: pattern.contentVersion,
        updatedAt: new Date().toISOString(),
        cursor: next ?? current,
        history: [...project.history, current].slice(-HISTORY_LIMIT),
        done: next === null,
      };
    }),
  };
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      patterns: [],
      projects: [],
      counters: [],

      addCounter: () => {
        const id = newId();
        const counter: Counter = { id, name: nextName(get().counters), value: 0, history: [] };
        set((state) => ({ counters: [...state.counters, counter] }));
        return id;
      },

      editCounter: (counterId, changes) =>
        set((state) => change(state.counters, counterId, (c) => ({ ...c, ...changes }))),

      count: (counterId, delta) =>
        set((state) => change(state.counters, counterId, (c) => changeValue(c, c.value + delta))),

      resetCounter: (counterId) =>
        set((state) => change(state.counters, counterId, (c) => changeValue(c, 0))),

      undoCounter: (counterId) => set((state) => change(state.counters, counterId, undoValue)),

      removeCounter: (counterId) =>
        set((state) => ({ counters: state.counters.filter((c) => c.id !== counterId) })),

      savePattern: (pattern) =>
        set((state) => ({
          patterns: state.patterns.some((p) => p.id === pattern.id)
            ? state.patterns.map((p) => (p.id === pattern.id ? pattern : p))
            : [...state.patterns, pattern],
        })),

      removePattern: (patternId) =>
        set((state) => ({
          patterns: state.patterns.filter((p) => p.id !== patternId),
          projects: state.projects.filter((p) => p.patternId !== patternId),
        })),

      createProject: (pattern, size) => {
        const id = newId();
        const now = new Date().toISOString();
        const start = planSteps(pattern, size)[0];
        const project: Project = {
          id,
          patternId: pattern.id,
          patternContentVersion: pattern.contentVersion,
          size,
          createdAt: now,
          updatedAt: now,
          cursor: cursorAt(start),
          history: [],
          done: false,
        };
        set((state) => ({ projects: [...state.projects, project] }));
        return id;
      },

      removeProject: (projectId) =>
        set((state) => ({ projects: state.projects.filter((p) => p.id !== projectId) })),

      shiftStripe: (projectId, sectionIndex, run, delta) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            if (project.id !== projectId) return project;
            const key = sectionKey(sectionIndex, run);
            const offsets = project.stripeOffsets ?? {};
            return { ...project, stripeOffsets: { ...offsets, [key]: (offsets[key] ?? 0) + delta } };
          }),
        })),

      restore: (data) => set(data),

      configureProject: (projectId, pattern, size) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            if (project.id !== projectId || !isUnstarted(project)) return project;
            return {
              ...project,
              patternId: pattern.id,
              patternContentVersion: pattern.contentVersion,
              size,
              updatedAt: new Date().toISOString(),
              cursor: cursorAt(planSteps(pattern, size)[0]),
              openRounds: undefined,
              stripeOffsets: undefined,
            };
          }),
        })),

      completeUnit: (projectId) => set((state) => move(state, projectId, advance)),

      finishStep: (projectId) => set((state) => move(state, projectId, leaveStep)),

      jumpToSection: (projectId, sectionIndex, run) =>
        set((state) =>
          move(state, projectId, (plan) => sectionStart(plan, sectionIndex, run) ?? undefined),
        ),

      undo: (projectId) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            const previous = project.history.at(-1);
            if (project.id !== projectId || !previous) return project;
            return {
              ...project,
              updatedAt: new Date().toISOString(),
              cursor: previous,
              history: project.history.slice(0, -1),
              done: false,
            };
          }),
        })),
    }),
    { name: "strickapp3000-v1", version: 1 },
  ),
);
