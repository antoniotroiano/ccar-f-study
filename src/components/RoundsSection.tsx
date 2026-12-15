/* Settings, "Rounds": defaults for a practice round. Each control is the same stored field as the one in the
   flow (catalog page), so there is one value and no copy. */
import { CONFIG, NEW_QUESTION_SHARE_CHOICES, type NewQuestionShare } from "../config";
import { useApp } from "../context";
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

export function RoundsSection() {
  const { state, updateSettings } = useApp();
  const { settings } = state;

  return (
    <>
      <h3>Questions per round</h3>
      <div className="choice-group even" role="group" aria-label="Questions per round">
        {CONFIG.ROUND_LENGTHS.map((length) => (
          <Choice
            key={length}
            label={String(length)}
            isSelected={settings.length === length}
            onSelect={() => updateSettings({ length })}
          />
        ))}
      </div>
      <p className="hint">
        The same choice as on the Practice page: a change in one place shows in both.
      </p>

      <h3>New questions</h3>
      <div className="choice-group even" role="group" aria-label="Share of new questions">
        {NEW_QUESTION_SHARE_CHOICES.map((share) => (
          <Choice
            key={share}
            label={SHARE_LABELS[share]}
            isSelected={settings.newQuestionShare === share}
            onSelect={() => updateSettings({ newQuestionShare: share })}
          />
        ))}
      </div>
      <p className="hint share-hint">{SHARE_TEXTS[settings.newQuestionShare]}</p>

      <SwitchRow
        id="settings-repeat-label"
        label="Repeat wrong questions"
        isOn={settings.repeatDefault}
        onToggle={() => updateSettings({ repeatDefault: !settings.repeatDefault })}
      >
        A wrong question comes back at the end of the round, up to {CONFIG.MAX_REPEATS} times. A
        catalog page can override this for that catalog.
      </SwitchRow>
      <SwitchRow
        id="settings-check-first-label"
        label="Check before answering"
        isOn={settings.checkFirst}
        onToggle={() => updateSettings({ checkFirst: !settings.checkFirst })}
      >
        Tapping an answer only selects it, and &quot;Check answer&quot; confirms it. Default on for
        phones and tablets.
      </SwitchRow>
    </>
  );
}
