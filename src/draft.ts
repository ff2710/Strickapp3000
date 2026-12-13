// Was Caro gerade beim Anlegen ausgewählt hat. Damit bleibt die Auswahl beim Zurückgehen erhalten
// und aus einem Durchgang entsteht nur ein Projekt. Gilt nur, solange die App offen ist.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface Draft {
  projectId: string | null;
  /** In diesem Durchgang angelegt: Nur dann darf dabei auch die Anleitung wechseln. */
  createdId: string | null;
  sizes: Record<string, string>;
  reset: () => void;
  created: (projectId: string) => void;
  chooseSize: (patternId: string, size: string) => void;
  adopt: (project: { id: string; patternId: string; size: string }) => void;
}

export const useDraft = create<Draft>()(
  persist(
    (set) => ({
      projectId: null,
      createdId: null,
      sizes: {},
      reset: () => set({ projectId: null, createdId: null, sizes: {} }),
      created: (createdId) => set({ createdId }),
      chooseSize: (patternId, size) => set((s) => ({ sizes: { ...s.sizes, [patternId]: size } })),
      adopt: ({ id, patternId, size }) =>
        set((s) => ({ projectId: id, sizes: { ...s.sizes, [patternId]: size } })),
    }),
    { name: "strickapp3000-entwurf", storage: createJSONStorage(() => sessionStorage) },
  ),
);
