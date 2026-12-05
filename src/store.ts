// Alles liegt nur auf diesem Gerät (localStorage).
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { advance, cursorAt, locate, planSteps, type Cursor } from "./logic/progress";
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
}

const HISTORY_LIMIT = 200;

interface State {
  patterns: Pattern[];
  projects: Project[];
  savePattern: (pattern: Pattern) => void;
  removePattern: (patternId: string) => void;
  createProject: (pattern: Pattern, size: string) => string;
  completeUnit: (projectId: string) => void;
  undo: (projectId: string) => void;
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

      completeUnit: (projectId) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            const pattern = state.patterns.find((p) => p.id === project.patternId);
            if (project.id !== projectId || project.done || !pattern) return project;
            const plan = planSteps(pattern, project.size);
            const current = locate(plan, project.cursor).cursor;
            const next = advance(plan, current);
            return {
              ...project,
              patternContentVersion: pattern.contentVersion,
              updatedAt: new Date().toISOString(),
              cursor: next ?? current,
              history: [...project.history, current].slice(-HISTORY_LIMIT),
              done: next === null,
            };
          }),
        })),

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
