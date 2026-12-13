// Zähler ohne Anleitung: Liste, ein Zähler groß, Name und Ziel ändern.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import SwipeToDelete, { closeSwipes } from "../components/SwipeToDelete";
import { card, ConfirmDelete, NotFound, primary, ProgressBar, Screen, secondary, TopBar } from "../components/ui";
import type { Counter } from "../logic/counter";
import { trySave, useStore } from "../store";

const label = (counter: Counter) => counter.name.trim() || "Ohne Namen";

const useCounter = () => {
  const { counterId } = useParams();
  return useStore((s) => s.counters.find((c) => c.id === counterId));
};

function SaveError({ show }: { show: boolean }) {
  return show ? (
    <p className="text-lg text-red-800" role="alert">
      Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.
    </p>
  ) : null;
}

export default function ZaehlerScreen() {
  const counters = useStore((s) => s.counters);
  const addCounter = useStore((s) => s.addCounter);
  const removeCounter = useStore((s) => s.removeCounter);
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<Counter | null>(null);
  const [saveError, setSaveError] = useState(false);

  const add = () => {
    let id = "";
    if (!trySave(() => (id = addCounter()))) return setSaveError(true);
    navigate(`/zaehler/${id}`);
  };
  const cancel = () => {
    setDeleting(null);
    closeSwipes();
  };

  return (
    <Screen title="Zähler">
      {counters.length === 0 && <p className="text-lg">Zum Mitzählen ohne Anleitung.</p>}
      <ul className="space-y-3">
        {counters.map((counter) => (
          <li key={counter.id}>
            <SwipeToDelete label={label(counter)} onDelete={() => setDeleting(counter)}>
              <Link to={`/zaehler/${counter.id}`} className={`${card} flex min-h-20 items-center justify-between gap-4`}>
                <span className="min-w-0 text-xl font-semibold break-words">{label(counter)}</span>
                <span className="shrink-0 text-3xl font-bold tabular-nums">
                  {counter.value}
                  {counter.goal && <span className="text-lg font-normal text-tinte/60"> / {counter.goal}</span>}
                </span>
              </Link>
            </SwipeToDelete>
          </li>
        ))}
      </ul>
      {counters.length > 0 && (
        <p className="text-center text-base text-tinte/60">Zum Löschen einen Zähler nach links wischen.</p>
      )}
      <SaveError show={saveError} />
      <button className={counters.length === 0 ? primary : secondary} onClick={add}>
        Neuer Zähler
      </button>

      {deleting && (
        <ConfirmDelete
          action="Zähler löschen"
          onCancel={cancel}
          onConfirm={() => {
            removeCounter(deleting.id);
            cancel();
          }}
        >
          <p>
            „{label(deleting)}“ mit dem Stand {deleting.value} wird unwiderruflich gelöscht.
          </p>
        </ConfirmDelete>
      )}
    </Screen>
  );
}

export function ZaehlerSeite() {
  const counter = useCounter();
  const { count, resetCounter, undoCounter } = useStore.getState();
  const [saveError, setSaveError] = useState(false);
  if (!counter) return <NotFound />;

  const { id, value, goal } = counter;
  const act = (change: () => void) => setSaveError(!trySave(change));

  return (
    <main className="flex h-full flex-col">
      <TopBar
        back
        title={label(counter)}
        right={
          <Link to={`/zaehler/${id}/aendern`} className="-mr-2 flex h-14 items-center px-2 text-lg text-tanne">
            Ändern
          </Link>
        }
      />
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          <output className="text-[min(8rem,20vh)] leading-none font-bold tabular-nums">{value}</output>
          {goal && (
            <>
              <p className="mt-2 text-[1.375rem]" role="status">
                {value >= goal ? "Ziel erreicht" : `von ${goal}`}
              </p>
              <div className="w-full">
                <ProgressBar percent={Math.min(100, Math.floor((100 * value) / goal))} />
              </div>
            </>
          )}
        </div>
        <SaveError show={saveError} />
        <div className="flex gap-3">
          <button className={secondary} disabled={counter.history.length === 0} onClick={() => act(() => undoCounter(id))}>
            Rückgängig
          </button>
          <button className={secondary} disabled={value === 0} onClick={() => act(() => resetCounter(id))}>
            Zurücksetzen
          </button>
        </div>
        <div className="flex gap-3">
          <button
            className={`${secondary} w-20! shrink-0 text-2xl!`}
            aria-label="Eins weniger"
            disabled={value === 0}
            onClick={() => act(() => count(id, -1))}
          >
            −1
          </button>
          <button className={`${primary} min-h-28 text-4xl!`} aria-label="Eins mehr" onClick={() => act(() => count(id, 1))}>
            +1
          </button>
        </div>
      </div>
    </main>
  );
}

const field = "h-14 w-full rounded-2xl border-2 border-tanne/30 bg-white px-4 text-lg";

export function ZaehlerAendern() {
  const counter = useCounter();
  const editCounter = useStore((s) => s.editCounter);
  const navigate = useNavigate();
  const [saveError, setSaveError] = useState(false);
  if (!counter) return <NotFound />;

  // Jede Eingabe wird sofort gespeichert, so geht beim Zurückwischen nichts verloren.
  const save = (changes: Partial<Pick<Counter, "name" | "goal">>) =>
    setSaveError(!trySave(() => editCounter(counter.id, changes)));

  return (
    <Screen title="Zähler ändern" back>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(-1);
        }}
      >
        <label className="block text-lg font-semibold">
          Name
          <input
            className={`${field} mt-1 font-normal`}
            value={counter.name}
            maxLength={40}
            autoComplete="off"
            enterKeyHint="done"
            // Verzögert, weil Safari sonst mit dem Fingertipp die Markierung wieder aufhebt.
            onFocus={({ target }) => setTimeout(() => target.setSelectionRange(0, target.value.length))}
            onChange={(event) => save({ name: event.target.value })}
          />
        </label>
        <label className="block text-lg font-semibold">
          Ziel (freiwillig)
          <input
            className={`${field} mt-1 font-normal`}
            value={counter.goal ?? ""}
            inputMode="numeric"
            autoComplete="off"
            placeholder="zum Beispiel 40"
            onChange={(event) => save({ goal: Number(event.target.value.replace(/\D/g, "").slice(0, 4)) || undefined })}
          />
        </label>
        <SaveError show={saveError} />
        <button className={primary}>Fertig</button>
      </form>
    </Screen>
  );
}
