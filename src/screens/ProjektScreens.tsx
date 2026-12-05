import { useParams } from "react-router-dom";
import Overview from "../components/Overview";
import { NotFound, Screen } from "../components/ui";
import { useStore } from "../store";

export const useProject = () => {
  const { projectId } = useParams();
  const project = useStore((s) => s.projects.find((p) => p.id === projectId));
  const pattern = useStore((s) => s.patterns.find((p) => p.id === project?.patternId));
  return project && pattern ? { project, pattern } : null;
};

export function ProjektUeberblick() {
  const found = useProject();
  if (!found) return <NotFound />;
  return (
    <Screen title={found.pattern.title} back>
      <Overview pattern={found.pattern} size={found.project.size} />
    </Screen>
  );
}
