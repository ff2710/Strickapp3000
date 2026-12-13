// Zähler ohne Anleitung.
export interface Counter {
  id: string;
  name: string;
  value: number;
  goal?: number;
  /** Frühere Stände zum Rückgängigmachen. */
  history: number[];
}

const HISTORY_LIMIT = 200;

export function changeValue(counter: Counter, value: number): Counter {
  const next = Math.max(0, value);
  if (next === counter.value) return counter;
  return { ...counter, value: next, history: [...counter.history, counter.value].slice(-HISTORY_LIMIT) };
}

export function undoValue(counter: Counter): Counter {
  const previous = counter.history.at(-1);
  if (previous === undefined) return counter;
  return { ...counter, value: previous, history: counter.history.slice(0, -1) };
}

/** „Zähler 1“, „Zähler 2“, …: die erste freie Nummer. */
export function nextName(counters: Pick<Counter, "name">[]): string {
  let n = 1;
  while (counters.some((c) => c.name === `Zähler ${n}`)) n++;
  return `Zähler ${n}`;
}
