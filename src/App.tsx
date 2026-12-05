import { useEffect } from "react";
import { Route, Routes, useLocation, useMatch } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import { NotFound } from "./components/ui";
import AnleitungenScreen from "./screens/AnleitungenScreen";
import NeueAnleitungScreen from "./screens/NeueAnleitungScreen";
import { AnleitungWaehlen, Groessenwahl, NeuUeberblick } from "./screens/NeuesProjektScreens";
import ProjekteScreen from "./screens/ProjekteScreen";
import { ProjektUeberblick } from "./screens/ProjektScreens";
import SchrittScreen from "./screens/SchrittScreen";
import ZaehlerScreen from "./screens/ZaehlerScreen";

export default function App() {
  const { pathname } = useLocation();
  // Beim Stricken gehört der Platz unten den Zählknöpfen.
  const knitting = useMatch("/projekt/:projectId");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={knitting ? "h-full" : "min-h-full pb-[calc(3.5rem+env(safe-area-inset-bottom))]"}>
      <Routes>
        <Route path="/" element={<ProjekteScreen />} />
        <Route path="/anleitungen" element={<AnleitungenScreen />} />
        <Route path="/anleitungen/neu" element={<NeueAnleitungScreen />} />
        <Route path="/neu" element={<AnleitungWaehlen />} />
        <Route path="/neu/:patternId" element={<NeuUeberblick />} />
        <Route path="/neu/:patternId/groesse" element={<Groessenwahl />} />
        <Route path="/projekt/:projectId" element={<SchrittScreen />} />
        <Route path="/projekt/:projectId/ueberblick" element={<ProjektUeberblick />} />
        <Route path="/zaehler" element={<ZaehlerScreen />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!knitting && <BottomNav />}
    </div>
  );
}
