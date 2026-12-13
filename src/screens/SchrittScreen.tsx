import { useState } from "react";
import { Link } from "react-router-dom";
import { NotFound, primary, secondary } from "../components/ui";
import { checkBefore, locate, percent, planSteps, reminders } from "../logic/progress";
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
  const finishStep = useStore((s) => s.finishStep);
  const jumpToSection = useStore((s) => s.jumpToSection);
  const [menuOpen, setMenuOpen] = useState(false);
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
    : step.kind === "rounds" || step.kind === "cycle" || step.kind === "openEnded"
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

  const check = project.done ? plan.at(-1)?.step.check : checkBefore(plan, index, cursor, project.history.at(-1));
  const hints = step.kind === "openEnded" ? reminders(step, cursor.roundInStep + 1) : [];

  // Jeder Abschnitt (bei times: jeder Durchgang) einmal, in Strickreihenfolge.
  const jumps = plan
    .filter((p, i) => plan.findIndex((q) => q.sectionIndex === p.sectionIndex && q.run === p.run) === i)
    .map(({ sectionIndex: si, run: r }) => ({
      si,
      r,
      label: pattern.sections[si].timesLabels?.[r] ?? pattern.sections[si].title,
    }));

  return (
    <main className="mx-auto flex h-full max-w-md flex-col gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <header className="flex items-center gap-2">
        <Link to="/" className="flex min-h-14 items-center pr-2 text-lg text-tanne">
          ‹ Zurück
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-center font-semibold">{pattern.title}</h1>
        <button className="flex min-h-14 items-center pl-2 text-lg text-tanne" onClick={() => setMenuOpen(true)}>
          Menü
        </button>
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
      {!project.done && step.kind === "openEnded" && (
        <div className="flex gap-3">
          <Tile label="Runde" value={String(cursor.roundInStep + 1)} color="bg-rose" />
          {step.untilCm! > 0 && <Tile label="Ziel" value={`${step.untilCm} cm`} color="bg-himmel" />}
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
            <div className="space-y-3 pb-2 text-center">
              <p className="text-4xl font-bold text-tanne">Geschafft!</p>
              <p className={instruction}>Du bist mit „{pattern.title}“ in Größe {project.size} fertig.</p>
            </div>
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

      {hints.map((hint) => (
        <p
          key={hint.text}
          className={`rounded-2xl px-4 py-2 text-[1.375rem] ${hint.due ? "bg-tanne font-semibold text-creme" : "text-tinte/70"}`}
          role={hint.due ? "status" : undefined}
        >
          {hint.due ? "Jetzt: " : "Als Nächstes: "}
          {hint.text}
        </p>
      ))}

      {check && (
        <p className="text-lg text-tinte/70">
          Prüfpunkt: {check.stitches} M{check.text ? `. ${check.text}` : ""}
        </p>
      )}

      {saveError && (
        <p className="text-lg text-red-800" role="alert">
          Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.
        </p>
      )}

      {!project.done && step.kind === "openEnded" && (
        <button className={secondary} onClick={() => act(finishStep)}>
          Länge erreicht
        </button>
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

      {menuOpen && (
        <div className="fixed inset-0 z-10 flex items-end bg-tinte/40" onClick={() => setMenuOpen(false)}>
          <div
            className="mx-auto max-h-[85%] w-full max-w-md space-y-2 overflow-y-auto rounded-t-3xl bg-creme p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
            role="dialog"
            aria-label="Menü"
            onClick={(event) => event.stopPropagation()}
          >
            <Link to="ueberblick" relative="path" className={secondary}>
              Überblick
            </Link>
            {!project.done && <p className="pt-2 font-semibold">Zu Abschnitt springen</p>}
            {!project.done && jumps.map(({ si, r, label }) => (
              <button
                key={`${si}-${r}`}
                className={secondary}
                onClick={() => {
                  act((id) => jumpToSection(id, si, r));
                  setMenuOpen(false);
                }}
              >
                {label}
              </button>
            ))}
            <button className={primary} onClick={() => setMenuOpen(false)}>
              Schließen
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
