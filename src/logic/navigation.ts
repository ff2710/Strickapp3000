// Die Seitenstruktur: Welche Seiten liegen „unter“ einer Seite? Danach richtet sich „Zurück“.

interface ProjectLike {
  id: string;
  patternId: string;
  history: unknown[];
  done: boolean;
}

/** Noch nichts gestrickt: Die Größe darf noch geändert werden. */
export function isUnstarted(project: Pick<ProjectLike, "history" | "done">): boolean {
  return !project.done && project.history.length === 0;
}

/**
 * Welches Projekt „Projekt starten“ ändert, statt ein neues anzulegen. Nur ein unbegonnenes: das
 * aus diesem Durchgang, oder das gerade geöffnete, wenn die Anleitung dieselbe bleibt.
 */
export function reusable<T extends ProjectLike>(
  projects: T[],
  draft: { projectId: string | null; createdId: string | null },
  patternId: string,
): T | undefined {
  return projects.find(
    (p) => p.id === draft.projectId && isUnstarted(p) && (p.patternId === patternId || p.id === draft.createdId),
  );
}

/** Ein Pfad und alle Seiten darüber: "/neu/a" → ["/", "/neu", "/neu/a"]. */
function withParents(path: string): string[] {
  const parts = path.split("/").filter(Boolean);
  return ["/", ...parts.map((_, i) => `/${parts.slice(0, i + 1).join("/")}`)];
}

/** Alle Seiten von der Startseite bis zur gezeigten. „Zurück“ geht darin einen Schritt nach links. */
export function chain(pathname: string, projects: ProjectLike[]): string[] {
  const path = pathname.replace(/(.)\/+$/, "$1");
  const [area, id, sub] = path.split("/").filter(Boolean);
  // Eigener Reiter, eigene Startseite: nicht unter „Projekte“.
  if (area === "zaehler") return withParents(path).slice(1);
  if (area !== "projekt" || !id) return withParents(path);

  const project = projects.find((p) => p.id === id);
  // Noch nichts gestrickt: Das Projekt hängt hinter der Größenwahl.
  const below =
    project && isUnstarted(project)
      ? withParents(`/neu/${encodeURIComponent(project.patternId)}/groesse`)
      : ["/"];
  return [...below, `/projekt/${id}`, ...(sub ? [path] : [])];
}
