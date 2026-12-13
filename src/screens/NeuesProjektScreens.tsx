// Neues Projekt: Anleitung wählen → Überblick → Größe wählen → Start.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Overview from "../components/Overview";
import { card, NotFound, primary, Screen } from "../components/ui";
import { useDraft } from "../draft";
import { reusable } from "../logic/navigation";
import { valueForSize } from "../logic/values";
import { trySave, useStore } from "../store";

const usePattern = () => {
  const { patternId } = useParams();
  return useStore((s) => s.patterns.find((p) => p.id === patternId));
};

export function AnleitungWaehlen() {
  const patterns = useStore((s) => s.patterns);
  return (
    <Screen title="Neues Projekt" back>
      {patterns.length === 0 ? (
        <>
          <p className="text-lg">
            Dafür brauchst du zuerst eine Anleitung. Lass dein PDF von Claude umwandeln und füge den Text ein.
          </p>
          <Link to="/neu/text-einfuegen" className={primary}>
            Neue Anleitung
          </Link>
        </>
      ) : (
        <>
          <p className="text-lg">Welche Anleitung möchtest du stricken?</p>
          <ul className="space-y-3">
            {patterns.map((pattern) => (
              <li key={pattern.id}>
                <Link to={`/neu/${encodeURIComponent(pattern.id)}`} className={`${card} block min-h-14`}>
                  <span className="text-xl font-semibold">{pattern.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}

export function NeuUeberblick() {
  const pattern = usePattern();
  if (!pattern) return <NotFound />;
  return (
    <Screen title={pattern.title} back>
      <Overview pattern={pattern} />
      <Link to="groesse" relative="path" className={primary}>
        Größe wählen
      </Link>
    </Screen>
  );
}

export function Groessenwahl() {
  const pattern = usePattern();
  const createProject = useStore((s) => s.createProject);
  const configureProject = useStore((s) => s.configureProject);
  const projects = useStore((s) => s.projects);
  const navigate = useNavigate();
  const { projectId, createdId, sizes: chosen, chooseSize, adopt, created } = useDraft();
  const [saveError, setSaveError] = useState(false);
  if (!pattern) return <NotFound />;

  const size = pattern.sizes.find((option) => option === chosen[pattern.id]);

  const start = () => {
    // Kommt Caro von der Schrittansicht zurück, wird dasselbe Projekt geändert.
    const draft = reusable(projects, { projectId, createdId }, pattern.id);
    let id = draft?.id ?? "";
    const save = () => {
      if (draft) configureProject(draft.id, pattern, size!);
      else id = createProject(pattern, size!);
    };
    if (!trySave(save)) return setSaveError(true);
    adopt({ id, patternId: pattern.id, size: size! });
    if (!draft) created(id);
    navigate(`/projekt/${id}`);
  };

  const { measurements, fit } = pattern.overview;
  const lines = (option: string) =>
    [measurements[0], fit].flatMap((m) => {
      const result = m ? valueForSize(m.values, pattern.sizes, option) : null;
      return m && result !== null ? [`${m.label}: ${result} ${m.unit}`] : [];
    });

  return (
    <Screen
      title="Deine Größe"
      back
      footer={
        <>
          {saveError && (
            <p className="mb-2 text-lg text-red-800" role="alert">
              Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.
            </p>
          )}
          <button className={primary} disabled={!size} onClick={start}>
            Projekt starten
          </button>
        </>
      }
    >
      <fieldset className="space-y-3">
        <legend className="sr-only">Größe</legend>
        {pattern.sizes.map((option) => (
          <label
            key={option}
            className={`${card} flex min-h-14 cursor-pointer items-center gap-4 border-2 ${
              size === option ? "border-tanne" : "border-transparent"
            }`}
          >
            <input
              type="radio"
              name="size"
              className="size-6 shrink-0 accent-tanne"
              checked={size === option}
              onChange={() => chooseSize(pattern.id, option)}
            />
            <span>
              <span className="block text-2xl font-bold">{option}</span>
              {lines(option).map((line) => (
                <span key={line} className="block text-tinte/70">
                  {line}
                </span>
              ))}
            </span>
          </label>
        ))}
      </fieldset>
    </Screen>
  );
}
