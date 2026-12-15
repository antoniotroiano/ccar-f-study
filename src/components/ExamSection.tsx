/* Settings, "Exam": default mode of a mock exam and the exam date. The mode is the same stored field as the
   one in the exam setup, so there is one value and no copy. */
import { EXAM_MODES } from "../config";
import { useApp } from "../context";
import { ExamDateField } from "./ExamDateField";
import { MODE_LABELS, MODE_TEXTS } from "./ExamSetup";
import { Choice } from "./parts";

export function ExamSection() {
  const { state, updateSettings } = useApp();
  const { settings } = state;

  return (
    <>
      <h3>Exam mode</h3>
      <div className="choice-group choice-group-column" role="group" aria-label="Exam mode">
        {EXAM_MODES.map((mode) => (
          <Choice
            key={mode}
            label={MODE_LABELS[mode]}
            isSelected={settings.examMode === mode}
            onSelect={() => updateSettings({ examMode: mode })}
          />
        ))}
      </div>
      <p className="hint">{MODE_TEXTS[settings.examMode]}</p>

      <ExamDateField />
    </>
  );
}
