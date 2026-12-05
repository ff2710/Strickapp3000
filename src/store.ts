// Alles liegt nur auf diesem Gerät (localStorage).
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { firstStep } from "./logic/resolve";
import type { Pattern } from "./schema";

export interface Cursor {
  sectionIndex: number;
  run: number;
  stepId: string;
  roundInStep: number;
  cycleIndex: number;
  roundInCycle: number;
}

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
}

interface State {
  patterns: Pattern[];
  projects: Project[];
  savePattern: (pattern: Pattern) => void;
  removePattern: (patternId: string) => void;
  createProject: (pattern: Pattern, size: string) => string;
}

/** Führt eine Änderung aus. Passt sie nicht in den Speicher, wird sie zurückgenommen. */
export function trySave(change: () => void): boolean {
  const { patterns, projects } = useStore.getState();
  try {
    change();
    return true;
  } catch {
    try {
      useStore.setState({ patterns, projects });
    } catch {
      // Der alte Stand liegt noch im Speicher, nur das erneute Schreiben ging nicht.
    }
    return false;
  }
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      patterns: [],
      projects: [],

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
        // Kein crypto.randomUUID: das fehlt beim Testen über http im WLAN.
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        const now = new Date().toISOString();
        const start = firstStep(pattern, size);
        const project: Project = {
          id,
          patternId: pattern.id,
          patternContentVersion: pattern.contentVersion,
          size,
          createdAt: now,
          updatedAt: now,
          cursor: {
            sectionIndex: start?.sectionIndex ?? 0,
            run: 0,
            stepId: start?.step.id ?? "",
            roundInStep: 0,
            cycleIndex: 0,
            roundInCycle: 0,
          },
          history: [],
          done: false,
        };
        set((state) => ({ projects: [...state.projects, project] }));
        return id;
      },
    }),
    { name: "strickapp3000-v1", version: 1 },
  ),
);
