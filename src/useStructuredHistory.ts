// Sorgt dafür, dass der Verlauf des Browsers immer der Seitenstruktur entspricht. Nur so führt
// die Wischgeste vom Rand zum selben Ziel wie der Zurück-Knopf.
import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { chain } from "./logic/navigation";
import { useStore } from "./store";

/** Welche Seite an welcher Stelle im Verlauf liegt. */
const seen: string[] = [];
const position = (): number => window.history.state?.idx ?? 0;

/** Gibt die Adresse zurück, die gezeigt werden soll. Während eines Umbaus bleibt sie stehen. */
export function useStructuredHistory(): string {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const projects = useStore((s) => s.projects);
  const rebuilding = useRef<{ pages: string[]; from: string } | null>(null);

  const wanted = rebuilding.current?.pages ?? chain(pathname, projects);
  const shown = wanted[wanted.length - 1];

  useEffect(() => {
    const at = position();
    const build = (pages: string[]) =>
      pages.forEach((page, i) => {
        seen[i] = page;
        navigate(page, { replace: i === 0 });
      });

    if (rebuilding.current) {
      const { pages, from } = rebuilding.current;
      if (at !== 0) {
        // Noch unterwegs zum Anfang. Kam eine andere Seite dazwischen, noch einmal dorthin.
        if (key !== from) {
          rebuilding.current = { pages, from: key };
          navigate(-at);
        }
        return;
      }
      rebuilding.current = null;
      build(pages);
      return;
    }
    seen[at] = shown;
    if (at === wanted.length - 1 && wanted.every((page, i) => seen[i] === page)) return;
    if (at === 0) return build(wanted);
    rebuilding.current = { pages: wanted, from: key };
    navigate(-at);
  }, [key, wanted.join(" ")]);

  return shown;
}
