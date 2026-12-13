import { useMemo, useRef } from "react";
import { matchPath, Route, Routes, useNavigationType } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import { backByButton, NavigationKind, NotFound } from "./components/ui";
import AnleitungenScreen from "./screens/AnleitungenScreen";
import NeueAnleitungScreen from "./screens/NeueAnleitungScreen";
import { AnleitungWaehlen, Groessenwahl, NeuUeberblick } from "./screens/NeuesProjektScreens";
import ProjekteScreen from "./screens/ProjekteScreen";
import { ProjektUeberblick } from "./screens/ProjektScreens";
import SchrittScreen from "./screens/SchrittScreen";
import SicherungScreen from "./screens/SicherungScreen";
import ZaehlerScreen, { ZaehlerAendern, ZaehlerSeite } from "./screens/ZaehlerScreen";
import { chain } from "./logic/navigation";
import { useStore } from "./store";
import { useStructuredHistory } from "./useStructuredHistory";

export default function App() {
  const shown = useStructuredHistory();
  const navigationKind = useNavigationType();

  // Tiefer in die App: von rechts hereinschieben. Zurück per Knopf: von links. Die Wischgeste
  // animiert Safari selbst, Reiterwechsel springen wie auf dem iPhone.
  const previous = useRef<string | null>(null);
  const slide = useMemo(() => {
    const from = previous.current;
    const byButton = backByButton.current;
    previous.current = shown;
    backByButton.current = false;
    if (from === null) return "";
    // Beide Tiefen mit dem jetzigen Stand: Die erste Runde ändert, wo ein Projekt hängt.
    const { projects } = useStore.getState();
    const before = chain(from, projects).length;
    const now = chain(shown, projects).length;
    if (now === before) return "";
    if (now > before) return "slide-forward";
    return byButton ? "slide-back" : "";
  }, [shown]);
  // Beim Stricken gehört der Platz unten den Zählknöpfen.
  const knitting = matchPath("/projekt/:projectId", shown) || matchPath("/zaehler/:counterId", shown);

  return (
    <div className="flex h-full flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <div className="min-h-0 flex-1 overflow-hidden">
        <div key={shown} className={`h-full ${slide}`}>
          <NavigationKind.Provider value={navigationKind}>
            <Routes location={shown}>
              <Route path="/" element={<ProjekteScreen />} />
              <Route path="/anleitungen" element={<AnleitungenScreen />} />
              <Route path="/anleitungen/neu" element={<NeueAnleitungScreen />} />
              <Route path="/neu" element={<AnleitungWaehlen />} />
              <Route path="/neu/text-einfuegen" element={<NeueAnleitungScreen />} />
              <Route path="/neu/:patternId" element={<NeuUeberblick />} />
              <Route path="/neu/:patternId/groesse" element={<Groessenwahl />} />
              <Route path="/projekt/:projectId" element={<SchrittScreen />} />
              <Route path="/projekt/:projectId/ueberblick" element={<ProjektUeberblick />} />
              <Route path="/sicherung" element={<SicherungScreen />} />
              <Route path="/zaehler" element={<ZaehlerScreen />} />
              <Route path="/zaehler/:counterId" element={<ZaehlerSeite />} />
              <Route path="/zaehler/:counterId/aendern" element={<ZaehlerAendern />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </NavigationKind.Provider>
        </div>
      </div>
      {!knitting && <BottomNav path={shown} />}
    </div>
  );
}
