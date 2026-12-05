import { Route, Routes } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import ProjekteScreen from "./screens/ProjekteScreen";
import ZaehlerScreen from "./screens/ZaehlerScreen";

export default function App() {
  return (
    <div className="min-h-full pb-14">
      <Routes>
        <Route path="/" element={<ProjekteScreen />} />
        <Route path="/zaehler" element={<ZaehlerScreen />} />
      </Routes>
      <BottomNav />
    </div>
  );
}
