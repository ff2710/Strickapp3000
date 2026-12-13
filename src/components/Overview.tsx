import { valueForSize } from "../logic/values";
import type { Pattern } from "../schema";
import { card } from "./ui";

export function Details({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className={card} open={open}>
      <summary className="flex min-h-14 cursor-pointer items-center text-lg font-semibold">{title}</summary>
      <div className="space-y-3 pt-2">{children}</div>
    </details>
  );
}

/** Ohne Größe fehlen Maße und Garnmenge, denn sie hängen von der Größe ab. */
export default function Overview({ pattern, size }: { pattern: Pattern; size?: string }) {
  const { overview, sizes } = pattern;
  const amount = (values: Parameters<typeof valueForSize>[0], unit: string) => {
    const result = size ? valueForSize(values, sizes, size) : null;
    return result === null ? "–" : `${result} ${unit}`;
  };

  return (
    <>
      <p className="text-lg">{overview.summary}</p>

      {size && overview.measurements.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 text-lg font-semibold">Maße in Größe {size}</h2>
          <dl className="space-y-1">
            {overview.measurements.map((m) => (
              <div key={m.label} className="flex justify-between gap-4">
                <dt>{m.label}</dt>
                <dd className="font-semibold whitespace-nowrap">{amount(m.values, m.unit)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {overview.materials.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 text-lg font-semibold">Material</h2>
          <ul className="space-y-2">
            {overview.materials.map((m) => (
              <li key={m.label} className="flex justify-between gap-4">
                <span>
                  {m.label}
                  {m.yarn && <span className="block text-tinte/60">{m.yarn}</span>}
                </span>
                {size && <span className="font-semibold whitespace-nowrap">{amount(m.values, m.unit)}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {overview.gauge && (
        <section className={card}>
          <h2 className="mb-1 text-lg font-semibold">Maschenprobe</h2>
          <p>{overview.gauge}</p>
        </section>
      )}

      {overview.needles.length > 0 && (
        <section className={card}>
          <h2 className="mb-1 text-lg font-semibold">Nadeln</h2>
          <ul>
            {overview.needles.map((needle) => (
              <li key={needle}>{needle}</li>
            ))}
          </ul>
        </section>
      )}

      {overview.notes.length > 0 && (
        <Details title="Vorab-Hinweise">
          {overview.notes.map((note) => (
            <div key={note.title}>
              <h3 className="font-semibold">{note.title}</h3>
              <p className="whitespace-pre-line">{note.text}</p>
            </div>
          ))}
        </Details>
      )}

      {pattern.open.length > 0 && (
        <Details title="Hinweise zur Umsetzung">
          {pattern.open.map((item) => (
            <p key={item.id}>{item.text}</p>
          ))}
        </Details>
      )}
    </>
  );
}
