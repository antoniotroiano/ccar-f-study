/* A running exam: one question at a time, or the overview. The answers are saved after every change.
   No feedback until the exam is submitted, except in review mode, where each answer is checked first. */
import { useEffect } from "react";
import { Icon } from "../components/Icon";
import { ExamTimer } from "../components/ExamTimer";
import { KeyboardHint } from "../components/KeyboardHint";
import { OptionButton } from "../components/OptionButton";
import { AnswerExplanation } from "../components/AnswerExplanation";
import { Bar } from "../components/parts";
import { QuestionStem } from "../components/QuestionStem";
import { SelectHint } from "../components/SelectHint";
import { useApp } from "../context";
import {
  countExamAnswered,
  countExamMarked,
  examPlanDelayMs,
  isExamAnswered,
  isPaceKnown,
  isTimedExam,
} from "../exam";
import {
  canOpenQuestion,
  checkAnswer,
  chooseOption,
  enterQuestion,
  isTimeUp,
  moveToQuestion,
  showOverview,
  toggleMark,
} from "../exam-flow";
import { useExamActions } from "../hooks/use-exam-actions";
import { useExamClock } from "../hooks/use-exam-clock";
import { useTimeAnnouncements } from "../hooks/use-time-announcements";
import { useQuestionShortcuts } from "../hooks/shortcuts";
import { isSelectionCorrect, percent, requiredSelections } from "../quiz";
import { SAVE_ERROR_MESSAGE } from "../round-flow";
import type { Answer, Exam } from "../types";

const MS_PER_MINUTE = 60_000;
const ON_PLAN_MINUTES = 2; // closer than this to the plan counts as on plan

// Timed exam: ahead of or behind the plan of two minutes per answered question
function PaceHint({ delayMs }: { delayMs: number }) {
  const minutes = Math.round(Math.abs(delayMs) / MS_PER_MINUTE);
  const text =
    minutes < ON_PLAN_MINUTES
      ? "on plan"
      : `${minutes} min ${delayMs < 0 ? "ahead of" : "behind"} plan`;
  return <span className="hint pace-hint">Pace: {text}</span>;
}

function PauseButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="pause-button" type="button" aria-label="Pause the exam" onClick={onClick}>
      <Icon name="pause" />
      <span>Pause</span>
    </button>
  );
}

interface ExamViewProps {
  exam: Exam;
  now: number;
  submit: (timedOut: boolean) => void;
}

function ExamQuestion({ exam, now, submit }: ExamViewProps) {
  const { dispatch, pauseRunAndLeave, showToast } = useApp();
  useQuestionShortcuts(true);
  const index = exam.currentIndex;
  const question = exam.questions[index];

  useEffect(() => {
    enterQuestion(exam);
  }, [exam, index]);

  if (!question) return null;
  const chosen = exam.answers[index] ?? [];
  const required = requiredSelections(question);
  const isLast = index === exam.questions.length - 1;
  const isChecked = exam.checked[index] === true;
  const isMarked = exam.marked[index] === true;
  const isAnswered = isExamAnswered(exam, index);
  const needsCheck = exam.mode === "review" && !isChecked;
  const answered = countExamAnswered(exam);
  // a checked answer is drawn like a round answer, so the options show right and wrong
  const checkedAnswer: Answer | undefined = isChecked
    ? { selected: chosen, isCorrect: isSelectionCorrect(question, chosen), rating: null }
    : undefined;

  function changed(isSaved: boolean) {
    dispatch({ type: "roundChanged" });
    if (!isSaved) showToast(SAVE_ERROR_MESSAGE);
  }

  function choose(optionIndex: number) {
    if (isTimeUp(exam)) {
      submit(true);
      return;
    }
    if (isChecked) return;
    changed(chooseOption(exam, optionIndex));
  }

  function goTo(target: number) {
    moveToQuestion(exam, target);
    dispatch({ type: "goToQuestion", index: target });
  }

  function openOverview() {
    showOverview(exam);
    dispatch({ type: "setView", view: "overview" });
  }

  let mainButton;
  if (needsCheck) {
    mainButton = (
      <button
        className="button"
        type="button"
        data-action="check-answer"
        disabled={!isAnswered}
        onClick={() => {
          const isSaved = checkAnswer(exam);
          if (isSaved !== null) changed(isSaved);
        }}
      >
        Check answer
      </button>
    );
  } else if (isLast) {
    mainButton = (
      <button className="button" type="button" data-action="overview" onClick={openOverview}>
        Review and submit
      </button>
    );
  } else {
    mainButton = (
      <button className="button" type="button" data-action="next" onClick={() => goTo(index + 1)}>
        Next
        <Icon name="next" />
      </button>
    );
  }

  return (
    <>
      <section className="screen with-action-bar">
        <h1 className="sr-only">
          Question {index + 1} of {exam.questions.length}
        </h1>
        <div className="topbar">
          <PauseButton onClick={() => pauseRunAndLeave()} />
          <ExamTimer exam={exam} now={now} />
          <Bar percent={percent(answered, exam.questions.length)} />
          <span className="counter">
            {index + 1}/{exam.questions.length}
          </span>
        </div>
        <div className="q-layout">
          <div className="q-side">
            <p className="exam-meta">
              <span className="hint exam-count">{answered} answered</span>
              {isTimedExam(exam) && isPaceKnown(exam) ? (
                <PaceHint delayMs={examPlanDelayMs(exam, now)} />
              ) : null}
            </p>
            <QuestionStem catalog={exam.catalog} question={question} isFoldable={false} />
            <SelectHint required={required} selectedCount={chosen.length} />
            <KeyboardHint isRating={false} />
          </div>
          <div className="q-main">
            <div className="options" role="group" aria-label="Answer options">
              {question.options.map((_, optionIndex) => (
                <OptionButton
                  key={optionIndex}
                  question={question}
                  index={optionIndex}
                  answer={checkedAnswer}
                  pending={chosen}
                  onClick={() => choose(optionIndex)}
                />
              ))}
            </div>
            {checkedAnswer ? (
              <section
                className={`feedback ${checkedAnswer.isCorrect ? "correct" : "wrong"}`}
                id="feedback"
                tabIndex={-1}
              >
                <h3 className="verdict">
                  <Icon name={checkedAnswer.isCorrect ? "check" : "cross"} />
                  {checkedAnswer.isCorrect ? "Correct" : "Not quite"}
                </h3>
                <AnswerExplanation
                  catalog={exam.catalog}
                  question={question}
                  selected={chosen}
                  showOptionText
                />
              </section>
            ) : null}
          </div>
        </div>
      </section>
      <nav className="action-bar" aria-label="Question navigation">
        <div className="action-bar-inner">
          <button
            className="button secondary"
            type="button"
            data-action="prev"
            aria-label="Back"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <Icon name="back" />
            <span className="back-label">Back</span>
          </button>
          <button
            className={`button secondary icon-only${isMarked ? " on" : ""}`}
            type="button"
            aria-label={isMarked ? "Marked for review" : "Mark for review"}
            aria-pressed={isMarked}
            title={isMarked ? "Marked for review" : "Mark for review"}
            onClick={() => changed(toggleMark(exam))}
          >
            <Icon name="flag" />
            <span className="icon-label">{isMarked ? "Marked" : "Mark"}</span>
          </button>
          <button
            className="button secondary icon-only"
            type="button"
            aria-label="Overview"
            title="Overview"
            onClick={openOverview}
          >
            <Icon name="grid" />
            <span className="icon-label">Overview</span>
          </button>
          {mainButton}
        </div>
      </nav>
    </>
  );
}

function ExamOverview({ exam, now, submit }: ExamViewProps) {
  const { dispatch, pauseRunAndLeave, confirm } = useApp();
  const answered = countExamAnswered(exam);
  const unanswered = exam.questions.length - answered;

  function open(index: number) {
    if (!canOpenQuestion(exam, index)) return;
    moveToQuestion(exam, index);
    dispatch({ type: "goToQuestion", index });
  }

  async function submitAfterQuestion() {
    const message =
      unanswered > 0
        ? `${unanswered} question(s) are not answered and will count as wrong. Submit the exam now?`
        : "Submit the exam now?";
    if (await confirm(message, { confirmLabel: "Submit" })) submit(false);
  }

  return (
    <>
      <section className="screen with-action-bar">
        <div className="topbar">
          <PauseButton onClick={() => pauseRunAndLeave()} />
          <ExamTimer exam={exam} now={now} />
          <h1 className="exam-overview-title">Overview</h1>
        </div>
        <p className="round-summary">
          {answered} answered · {unanswered} not answered · {countExamMarked(exam)} marked
        </p>
        <div className="qgrid">
          {exam.questions.map((question, index) => {
            const isAnswered = isExamAnswered(exam, index);
            const isMarked = exam.marked[index] === true;
            const label = `Question ${index + 1}${isAnswered ? ", answered" : ", not answered"}${isMarked ? ", marked" : ""}`;
            return (
              <button
                key={question.id}
                className={`qcell${isAnswered ? " answered" : ""}${isMarked ? " marked" : ""}${index === exam.currentIndex ? " current" : ""}`}
                type="button"
                aria-label={label}
                onClick={() => open(index)}
              >
                {index + 1}
                {isMarked ? <Icon name="flag" /> : null}
              </button>
            );
          })}
        </div>
        <p className="hint">
          Filled = answered. Outline = not answered yet. Flag = marked for review. Tap any number to
          open it.
        </p>
        {countExamMarked(exam) > 0 ? (
          <>
            <h2>Marked for review</h2>
            <ul className="marked-list">
              {exam.questions.map((question, index) =>
                exam.marked[index] ? (
                  <li key={question.id}>
                    <button className="marked-item" type="button" onClick={() => open(index)}>
                      <span className="marked-number">{index + 1}</span>
                      <span>{question.question}</span>
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
          </>
        ) : null}
      </section>
      <nav className="action-bar" aria-label="Overview navigation">
        <div className="action-bar-inner">
          <button
            className="button secondary"
            type="button"
            onClick={() => dispatch({ type: "setView", view: "question" })}
          >
            <Icon name="back" />
            Back to question
          </button>
          <button className="button" type="button" onClick={submitAfterQuestion}>
            Submit exam
          </button>
        </div>
      </nav>
    </>
  );
}

export function ExamScreen() {
  const { state } = useApp();
  if (!state.exam) return null;
  return <ExamRun exam={state.exam} />;
}

function ExamRun({ exam }: { exam: Exam }) {
  const { state, announce } = useApp();
  const { submit } = useExamActions();
  const submitExam = (timedOut: boolean) => submit(exam, timedOut);
  const now = useExamClock(exam, () => submitExam(true));
  useTimeAnnouncements(exam, now, announce);
  const View = state.view === "overview" ? ExamOverview : ExamQuestion;
  return <View exam={exam} now={now} submit={submitExam} />;
}
