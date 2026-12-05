// Neues Projekt: Anleitung wählen → Überblick → Größe wählen → Start.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Overview from "../components/Overview";
import { card, NotFound, primary, Screen } from "../components/ui";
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
          <p className="text-lg">Dafür brauchst du zuerst eine Anleitung.</p>
          <Link to="/anleitungen/neu" className={primary}>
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
  const navigate = useNavigate();
  const [size, setSize] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  if (!pattern) return <NotFound />;

  const start = () => {
    let id = "";
    if (!trySave(() => (id = createProject(pattern, size!)))) return setSaveError(true);
    navigate(`/projekt/${id}`, { replace: true });
  };

  const { measurements, fit } = pattern.overview;
  const lines = (option: string) =>
    [measurements[0], fit].flatMap((m) => {
      const result = m ? valueForSize(m.values, pattern.sizes, option) : null;
      return m && result !== null ? [`${m.label}: ${result} ${m.unit}`] : [];
    });

  return (
    <Screen title="Deine Größe" back>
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
              onChange={() => setSize(option)}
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
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] bg-creme py-3">
        {saveError && (
          <p className="mb-2 text-lg text-red-800" role="alert">
            Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.
          </p>
        )}
        <button className={primary} disabled={!size} onClick={start}>
          Projekt starten
        </button>
      </div>
    </Screen>
  );
}
