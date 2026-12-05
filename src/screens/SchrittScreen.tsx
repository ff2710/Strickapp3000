import { useState } from "react";
import { Link } from "react-router-dom";
import { NotFound, primary, secondary } from "../components/ui";
import { locate, percent, planSteps } from "../logic/progress";
import { trySave, useStore } from "../store";
import { useProject } from "./ProjektScreens";

const SIDE = { rs: "Hinreihe", ws: "Rückreihe" };
const instruction = "text-[1.375rem] leading-relaxed whitespace-pre-line";

function Tile({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={`flex-1 rounded-2xl p-3 text-center ${color}`}>
      <div className="text-base">{label}</div>
      <div className="text-3xl font-bold tabular-nums">{value}</div>
    </div>
  );
}

export default function SchrittScreen() {
  const found = useProject();
  const completeUnit = useStore((s) => s.completeUnit);
  const undo = useStore((s) => s.undo);
  const [saveError, setSaveError] = useState(false);
  if (!found) return <NotFound />;

  const { project, pattern } = found;
  const plan = planSteps(pattern, project.size);
  const { index, cursor } = locate(plan, project.cursor);
  const { step, sectionIndex, run } = plan[index];
  const section = pattern.sections[sectionIndex];
  const done = percent(plan, project.cursor, project.done);

  const round = step.rounds?.[cursor.roundInCycle];
  const side = round?.side ?? step.side;
  const buttonLabel = side
    ? "Reihe geschafft"
    : step.kind === "rounds" || step.kind === "cycle"
      ? "Runde geschafft"
      : "Weiter";

  // Einleitungen stehen beim ersten Mal oben, danach aufklappbar. So bleibt die Runde im Blick.
  const first = plan.findIndex((p) => p.sectionIndex === sectionIndex && p.run === run);
  const intros = [
    index === first && section.intro,
    step.intro,
  ].filter((text): text is string => Boolean(text));
  const introOpen =
    cursor.roundInStep === 0 && cursor.cycleIndex === 0 && cursor.roundInCycle === 0;

  const act = (change: (id: string) => void) => setSaveError(!trySave(() => change(project.id)));

  return (
    <main className="mx-auto flex h-full max-w-md flex-col gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <header className="flex items-center gap-2">
        <Link to="/" className="flex min-h-14 items-center pr-2 text-lg text-tanne">
          ‹ Zurück
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-center font-semibold">{pattern.title}</h1>
        <Link to="ueberblick" relative="path" className="flex min-h-14 items-center pl-2 text-lg text-tanne">
          Überblick
        </Link>
      </header>

      <div>
        <div className="flex justify-between gap-3">
          <span className="font-semibold">
            {project.done ? "Fertig" : (section.timesLabels?.[run] ?? section.title)}
          </span>
          <span className="tabular-nums">{done} %</span>
        </div>
        <div
          className="mt-1 h-3 overflow-hidden rounded-full bg-tanne/15"
          role="progressbar"
          aria-label="Fortschritt"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full bg-tanne transition-[width] duration-200" style={{ width: `${done}%` }} />
        </div>
      </div>

      {!project.done && step.kind === "cycle" && (
        <div className="flex gap-3">
          <Tile
            label="Runde im Zyklus"
            value={`${cursor.roundInCycle + 1}/${step.rounds!.length}`}
            color="bg-rose"
          />
          <Tile label="Zyklus" value={`${cursor.cycleIndex + 1}/${step.repeat}`} color="bg-himmel" />
        </div>
      )}
      {!project.done && step.kind === "rounds" && (
        <div className="flex">
          <Tile label="Runde" value={`${cursor.roundInStep + 1}/${step.count}`} color="bg-rose" />
        </div>
      )}

      {/* key: jeder neue Schritt beginnt oben */}
      <div className="flex min-h-0 flex-1 flex-col" key={`${index}-${cursor.cycleIndex}-${cursor.roundInCycle}`}>
        <article className="min-h-0 overflow-y-auto rounded-2xl bg-white px-4 pt-4 shadow-sm">
          {project.done ? (
            <p className={instruction}>Geschafft! Du hast alle Schritte erledigt.</p>
          ) : (
            <div className="space-y-3">
              {step.title && <h2 className="text-lg font-semibold">{step.title}</h2>}
              {introOpen && intros.map((text) => (
                <p key={text} className={instruction}>
                  {text}
                </p>
              ))}
              {(round?.label ?? step.label ?? side) && (
                <p className="text-lg font-semibold text-tanne">
                  {[round?.label ?? step.label, side && SIDE[side]].filter(Boolean).join(" · ")}
                </p>
              )}
              <p className={instruction}>{round?.text ?? step.text}</p>
              {!introOpen && intros.length > 0 && (
                <details>
                  <summary className="flex min-h-14 cursor-pointer items-center text-tanne">
                    Einleitung zeigen
                  </summary>
                  {intros.map((text) => (
                    <p key={text} className={instruction}>
                      {text}
                    </p>
                  ))}
                </details>
              )}
            </div>
          )}
          {/* Bleibt am unteren Rand kleben und zeigt, dass es weitergeht. Am Textende deckt er nichts ab. */}
          <div className="pointer-events-none sticky bottom-0 h-10 bg-linear-to-t from-white to-transparent" />
        </article>
      </div>

      {saveError && (
        <p className="text-lg text-red-800" role="alert">
          Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.
        </p>
      )}

      <div className="flex gap-3">
        <button
          className={`${secondary} w-20! shrink-0 text-3xl`}
          aria-label="Rückgängig"
          disabled={project.history.length === 0}
          onClick={() => act(undo)}
        >
          −
        </button>
        {project.done ? (
          <Link to="/" className={primary}>
            Zu den Projekten
          </Link>
        ) : (
          <button className={`${primary} min-h-20`} onClick={() => act(completeUnit)}>
            {buttonLabel}
          </button>
        )}
      </div>
    </main>
  );
}
