import { useState, type ReactNode } from "react";
import type { Catalog, RoundQuestion } from "../types";

interface ScenarioBoxProps {
  catalog: Catalog;
  question: RoundQuestion;
  chips?: ReactNode; // tags of the question, shown in the same line as the scenario title
}

// Scenario context of a question (optional field): one line with the title, the description unfolds below.
// An open scenario stays open for the next question of the same scenario. Unknown ids show only the chips.
export function ScenarioBox({ catalog, question, chips }: ScenarioBoxProps) {
  const [openScenario, setOpenScenario] = useState<string | null>(null);
  const scenario = catalog.scenarios?.find((item) => item.id === question.scenario);
  if (!question.scenario || !scenario) {
    return chips ? <div className="stem-row">{chips}</div> : null;
  }
  return (
    <details
      className="scenario"
      open={openScenario === scenario.id}
      onToggle={(event) => setOpenScenario(event.currentTarget.open ? scenario.id : null)}
    >
      <summary className="stem-row">
        {chips}
        <span className="scenario-label">Scenario</span>
        <span className="scenario-title">{scenario.title}</span>
      </summary>
      <p>{scenario.description}</p>
    </details>
  );
}
