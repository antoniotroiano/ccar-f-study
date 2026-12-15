/* Settings, "Learning": defaults for rounds and exams. Each switch is the same stored field as the one in the
   flow (catalog page, exam setup), so there is one value and no copy. */
import { CONFIG, EXAM_MODES, NEW_QUESTION_SHARE_CHOICES, type NewQuestionShare } from "../config";
import { useApp } from "../context";
import { ExamDateField } from "./ExamDateField";
import { MODE_LABELS, MODE_TEXTS } from "./ExamSetup";
import { Choice, SwitchRow } from "./parts";

const SHARE_LABELS: Record<NewQuestionShare, string> = {
  few: "Few",
  balanced: "Balanced",
  many: "Many",
};

const SHARE_TEXTS: Record<NewQuestionShare, string> = {
  few: "About a quarter of a round is questions you have not seen yet. The rest repeats what you know least.",
  balanced: "About half of a round is new questions. The rest repeats what you know least.",
  many: "About three quarters of a round is new questions. Good for covering a catalog the first time.",
};

export function LearningSection() {
  const { state, updateSettings } = useApp();
  const { settings } = state;

  return (
    <>
      <h3>Questions per round</h3>
      <div className="choice-group" role="group" aria-label="Questions per round">
        {CONFIG.ROUND_LENGTHS.map((length) => (
          <Choice
            key={length}
            label={String(length)}
            isSelected={settings.length === length}
            onSelect={() => updateSettings({ length })}
          />
        ))}
      </div>

      <h3>New questions</h3>
      <div className="choice-group" role="group" aria-label="Share of new questions">
        {NEW_QUESTION_SHARE_CHOICES.map((share) => (
          <Choice
            key={share}
            label={SHARE_LABELS[share]}
            isSelected={settings.newQuestionShare === share}
            onSelect={() => updateSettings({ newQuestionShare: share })}
          />
        ))}
      </div>
      <p className="hint">{SHARE_TEXTS[settings.newQuestionShare]}</p>

      <SwitchRow
        id="settings-repeat-label"
        label="Repeat wrong questions"
        isOn={settings.repeatDefault}
        onToggle={() => updateSettings({ repeatDefault: !settings.repeatDefault })}
      >
        A wrong question comes back at the end of the round, up to {CONFIG.MAX_REPEATS} times. This
        is the default for catalogs. A catalog page can set its own choice, which wins.
      </SwitchRow>
      <SwitchRow
        id="settings-check-first-label"
        label="Check before answering"
        isOn={settings.checkFirst}
        onToggle={() => updateSettings({ checkFirst: !settings.checkFirst })}
      >
        Tapping an answer only selects it. The answer counts when you press &quot;Check
        answer&quot;. On a phone this is on until you switch it off.
      </SwitchRow>

      <h3>Exam mode</h3>
      <div className="choice-group" role="group" aria-label="Exam mode">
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
