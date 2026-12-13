import { matchPath, Route, Routes, useNavigationType } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import { NavigationKind, NotFound } from "./components/ui";
import AnleitungenScreen from "./screens/AnleitungenScreen";
import NeueAnleitungScreen from "./screens/NeueAnleitungScreen";
import { AnleitungWaehlen, Groessenwahl, NeuUeberblick } from "./screens/NeuesProjektScreens";
import ProjekteScreen from "./screens/ProjekteScreen";
import { ProjektUeberblick } from "./screens/ProjektScreens";
import SchrittScreen from "./screens/SchrittScreen";
import ZaehlerScreen, { ZaehlerAendern, ZaehlerSeite } from "./screens/ZaehlerScreen";
import { useStructuredHistory } from "./useStructuredHistory";

export default function App() {
  const shown = useStructuredHistory();
  const navigationKind = useNavigationType();
  // Beim Stricken gehört der Platz unten den Zählknöpfen.
  const knitting = matchPath("/projekt/:projectId", shown) || matchPath("/zaehler/:counterId", shown);

  return (
    <div className="flex h-full flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <div className="min-h-0 flex-1">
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
            <Route path="/zaehler" element={<ZaehlerScreen />} />
            <Route path="/zaehler/:counterId" element={<ZaehlerSeite />} />
            <Route path="/zaehler/:counterId/aendern" element={<ZaehlerAendern />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </NavigationKind.Provider>
      </div>
      {!knitting && <BottomNav path={shown} />}
    </div>
  );
}
