import type { Catalog, RoundQuestion } from "../types";

// Scenario context of a question (optional field). Unknown ids show nothing.
export function ScenarioBox({ catalog, question }: { catalog: Catalog; question: RoundQuestion }) {
  const scenario = catalog.scenarios?.find((item) => item.id === question.scenario);
  if (!question.scenario || !scenario) return null;
  return (
    <details className="scenario">
      <summary>
        <span className="scenario-label">Scenario</span> {scenario.title}
      </summary>
      <p>{scenario.description}</p>
    </details>
  );
}
