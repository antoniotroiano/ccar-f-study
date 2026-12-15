/* Exam date: the start page counts the days. A day in the past is refused and the field shows the saved value again. */
import { useState } from "react";
import { useApp } from "../context";
import { localDateString } from "../lib/dates";
import { chooseExamDate } from "../more-flow";

export function ExamDateField() {
  const { state, updateSettings } = useApp();
  const [today] = useState(() => localDateString(Date.now())); // earliest day to pick
  const [dateError, setDateError] = useState<string | null>(null);
  const { examDate } = state.settings;

  function changeExamDate(value: string) {
    const choice = chooseExamDate(value, Date.now());
    if ("error" in choice) {
      setDateError(choice.error);
      return;
    }
    setDateError(null);
    updateSettings({ examDate: choice.date });
  }

  return (
    <>
      <div className="exam-date">
        <label className="exam-date-field">
          <span>Exam date</span>
          <input
            type="date"
            lang="en"
            value={examDate ?? ""}
            min={today}
            onChange={(event) => changeExamDate(event.target.value)}
          />
        </label>
        {examDate ? (
          <button
            className="button ghost"
            type="button"
            aria-label="Remove exam date"
            onClick={() => {
              setDateError(null);
              updateSettings({ examDate: null });
            }}
          >
            Remove
          </button>
        ) : null}
      </div>
      <p className="hint">Planning an exam day? Set a date and the start page counts the days.</p>
      {dateError ? (
        <p className="notice" role="status">
          {dateError}
        </p>
      ) : null}
    </>
  );
}
