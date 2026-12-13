import { useState } from "react";
import { Link } from "react-router-dom";
import { card, primary, Screen, Sheet, SheetGroup, sheetRow } from "../components/ui";
import { useStore } from "../store";

export default function AnleitungenScreen() {
  const patterns = useStore((s) => s.patterns);
  const projects = useStore((s) => s.projects);
  const removePattern = useStore((s) => s.removePattern);
  const [asking, setAsking] = useState<string | null>(null);

  return (
    <Screen title="Anleitungen" back>
      {patterns.length === 0 && <p className="text-lg">
          Du hast noch keine Anleitung. Lass dein PDF von Claude umwandeln und füge den Text hier ein.
        </p>}
      <ul className="space-y-3">
        {patterns.map((pattern) => {
          const count = projects.filter((p) => p.patternId === pattern.id).length;
          return (
            <li key={pattern.id} className={`${card} space-y-2`}>
              <h2 className="text-xl font-semibold">{pattern.title}</h2>
              {pattern.designer && <p className="text-tinte/60">{pattern.designer}</p>}
              <button className="min-h-14 text-lg text-red-700" onClick={() => setAsking(pattern.id)}>
                Entfernen
              </button>
              {asking === pattern.id && (
                <Sheet label="Anleitung entfernen" onClose={() => setAsking(null)}>
                  <SheetGroup>
                    <p className="p-4 text-center text-lg">
                      „{pattern.title}“ wirklich entfernen?
                      {count === 1 && " Dein Projekt dazu und sein Stand werden auch gelöscht."}
                      {count > 1 && ` Deine ${count} Projekte dazu und ihr Stand werden auch gelöscht.`}
                    </p>
                    <button className={`${sheetRow} text-red-700`} onClick={() => removePattern(pattern.id)}>
                      Entfernen
                    </button>
                  </SheetGroup>
                </Sheet>
              )}
            </li>
          );
        })}
      </ul>
      <Link to="/anleitungen/neu" className={primary}>
        Neue Anleitung
      </Link>
    </Screen>
  );
}
