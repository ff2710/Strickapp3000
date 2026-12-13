import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SwipeToDelete, { closeSwipes } from "../components/SwipeToDelete";
import { card, primary, ProgressBar, Screen, secondary, Sheet, SheetGroup, sheetRow } from "../components/ui";
import { useDraft } from "../draft";
import { isUnstarted } from "../logic/navigation";
import { lastActive, summarize } from "../logic/summary";
import type { Pattern } from "../schema";
import { type Project, useStore } from "../store";

interface Entry {
  project: Project;
  pattern: Pattern;
}

/** Wo das Projekt steht, in einer Zeile. */
function status({ project, pattern }: Entry): string {
  if (project.done) return "Stand: Fertig";
  if (isUnstarted(project)) return "Stand: Noch nicht begonnen";
  return `Stand: ${summarize(pattern, project).percent} %, zuletzt ${lastActive(project.updatedAt)}`;
}

/** Eine Karte. large = das zuletzt benutzte Projekt mit allem, was Caro zum Weitermachen wissen will. */
function ProjectCard({ project, pattern, large }: Entry & { large?: boolean }) {
  const resetDraft = useDraft((s) => s.reset);
  const { percent, section, detail } = summarize(pattern, project);
  const unstarted = isUnstarted(project);
  const when = unstarted ? "Noch nicht begonnen" : lastActive(project.updatedAt);

  return (
    <Link to={`/projekt/${project.id}`} className={`${card} block`} onClick={resetDraft}>
      <span className={`block font-semibold ${large ? "text-2xl" : "text-xl"}`}>{pattern.title}</span>
      <span className="block text-tinte/60">
        Größe {project.size} · {project.done ? "Fertig" : when}
      </span>
      {!project.done && (
        <>
          <span className={`mt-3 flex justify-between gap-3 ${large ? "text-lg" : ""}`}>
            <span className="font-semibold">{section}</span>
            <span className="tabular-nums">{percent} %</span>
          </span>
          {large &&
            detail.map((line) => (
              <span key={line} className="block text-lg">
                {line}
              </span>
            ))}
          <ProgressBar percent={percent} />
          {large && <span className={`${primary} mt-4`}>{unstarted ? "Anfangen" : "Weiterstricken"}</span>}
        </>
      )}
    </Link>
  );
}

export default function ProjekteScreen() {
  const projects = useStore((s) => s.projects);
  const patterns = useStore((s) => s.patterns);
  const removeProject = useStore((s) => s.removeProject);
  const resetDraft = useDraft((s) => s.reset);
  const [deleting, setDeleting] = useState<Entry | null>(null);

  // Die Homescreen-App bleibt oft offen. Beim Zurückkommen neu zeichnen, sonst steht da noch „Heute“.
  const [, redraw] = useState(0);
  useEffect(() => {
    const onShow = () => redraw((n) => n + 1);
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);

  // Zuletzt benutzt zuerst.
  const entries = [...projects]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .flatMap((project): Entry[] => {
      const pattern = patterns.find((p) => p.id === project.patternId);
      return pattern ? [{ project, pattern }] : [];
    });
  const [current, ...others] = entries.filter((e) => !e.project.done);
  const finished = entries.filter((e) => e.project.done);

  const row = (entry: Entry, large?: boolean) => (
    <SwipeToDelete
      key={entry.project.id}
      label={`${entry.pattern.title}, Größe ${entry.project.size}`}
      onDelete={() => setDeleting(entry)}
    >
      <ProjectCard {...entry} large={large} />
    </SwipeToDelete>
  );
  const group = (title: string, list: Entry[]) =>
    list.length > 0 && (
      <section className="space-y-3">
        <h2 className="pt-2 text-lg font-semibold">{title}</h2>
        {list.map((entry) => row(entry))}
      </section>
    );
  const cancel = () => {
    setDeleting(null);
    closeSwipes();
  };

  return (
    <Screen title="Projekte">
      {entries.length === 0 && <p className="text-lg">Du hast noch kein Projekt.</p>}
      {current && row(current, true)}
      {group("Weitere Projekte", others)}
      {group("Fertig", finished)}
      {entries.length > 0 && (
        <p className="text-center text-base text-tinte/60">Zum Löschen ein Projekt nach links wischen.</p>
      )}
      <Link to="/neu" className={current ? secondary : primary} onClick={resetDraft}>
        Neues Projekt
      </Link>
      <Link to="/anleitungen" className={secondary}>
        Anleitungen
      </Link>

      {deleting && (
        <Sheet label="Projekt löschen" onClose={cancel}>
          <SheetGroup>
            <div className="p-4 text-center text-lg">
              <p className="font-semibold">Achtung</p>
              <p>
                Das Projekt „{deleting.pattern.title}“ in Größe {deleting.project.size} und damit dein ganzer
                Fortschritt werden unwiderruflich gelöscht.
              </p>
              {/* Zwei Projekte können gleich heißen. Der Stand zeigt, welches gemeint ist. */}
              <p className="mt-2 font-semibold">{status(deleting)}</p>
              <p className="mt-2 text-tinte/60">Die Anleitung bleibt erhalten.</p>
            </div>
            <button
              className={`${sheetRow} text-red-700`}
              onClick={() => {
                removeProject(deleting.project.id);
                cancel();
              }}
            >
              Projekt löschen
            </button>
          </SheetGroup>
        </Sheet>
      )}
    </Screen>
  );
}
