import { Link } from "react-router-dom";
import { card, primary, Screen, secondary } from "../components/ui";
import { useStore } from "../store";

export default function ProjekteScreen() {
  const projects = useStore((s) => s.projects);
  const patterns = useStore((s) => s.patterns);

  return (
    <Screen title="Projekte">
      {projects.length === 0 && <p className="text-lg">Du hast noch kein Projekt.</p>}
      <ul className="space-y-3">
        {projects.map((project) => (
          <li key={project.id}>
            <Link to={`/projekt/${project.id}`} className={`${card} block min-h-14`}>
              <span className="block text-xl font-semibold">
                {patterns.find((p) => p.id === project.patternId)?.title}
              </span>
              <span className="text-tinte/60">Größe {project.size}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/neu" className={primary}>
        Neues Projekt
      </Link>
      <Link to="/anleitungen" className={secondary}>
        Anleitungen
      </Link>
    </Screen>
  );
}
