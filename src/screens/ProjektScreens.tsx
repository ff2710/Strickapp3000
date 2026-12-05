import { Link, useParams } from "react-router-dom";
import Overview from "../components/Overview";
import { card, NotFound, Screen, secondary } from "../components/ui";
import { firstStep } from "../logic/resolve";
import { useStore } from "../store";

const useProject = () => {
  const { projectId } = useParams();
  const project = useStore((s) => s.projects.find((p) => p.id === projectId));
  const pattern = useStore((s) => s.patterns.find((p) => p.id === project?.patternId));
  return project && pattern ? { project, pattern } : null;
};

/** Platzhalter bis Phase 2: zeigt nur den ersten Schritt. */
export function SchrittScreen() {
  const found = useProject();
  if (!found) return <NotFound />;
  const { project, pattern } = found;
  const start = firstStep(pattern, project.size);
  const step = start?.step;

  return (
    <Screen title={pattern.title} back="/">
      <p className="text-tinte/60">
        Größe {project.size}
        {start && ` · ${pattern.sections[start.sectionIndex].title}`}
      </p>
      {step && (
        <article className={`${card} space-y-2`}>
          {step.title && <h2 className="text-lg font-semibold">{step.title}</h2>}
          {step.intro && <p className="text-[1.375rem] leading-relaxed">{step.intro}</p>}
          <p className="text-[1.375rem] leading-relaxed whitespace-pre-line">
            {step.text ?? step.rounds?.[0]?.text}
          </p>
        </article>
      )}
      <p className="text-lg">Das Weiterklicken kommt bald.</p>
      <Link to="ueberblick" relative="path" className={secondary}>
        Überblick
      </Link>
    </Screen>
  );
}

export function ProjektUeberblick() {
  const found = useProject();
  if (!found) return <NotFound />;
  return (
    <Screen title={found.pattern.title} back>
      <Overview pattern={found.pattern} size={found.project.size} />
    </Screen>
  );
}
