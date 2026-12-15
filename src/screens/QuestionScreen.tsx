/* One question of a learning round: options, feedback, rating and navigation.
   The answered state is drawn too, so going back shows the feedback again.
   This is the one run screen of every round mode (mixed, mistakes, weak, diagnostic): do not branch on round.mode here.
   `RunModes.test.tsx` fails when the modes start to look different. */
import { useEffect, useState } from "react";
import { AnswerExplanation } from "../components/AnswerExplanation";
import { BookmarkButton } from "../components/BookmarkButton";
import { Icon } from "../components/Icon";
import { KeyboardHint } from "../components/KeyboardHint";
import { OptionButton } from "../components/OptionButton";
import { QuestionStem } from "../components/QuestionStem";
import { SelectHint } from "../components/SelectHint";
import { Bar } from "../components/parts";
import { CONFIG, RATINGS, type Rating } from "../config";
import { useApp } from "../context";
import { useQuestionShortcuts } from "../hooks/shortcuts";
import {
  answerStates,
  isAnswered,
  isCompleted,
  needsRating,
  percent,
  requiredSelections,
  countCompleted,
  toggleSelection,
} from "../quiz";
import {
  SAVE_ERROR_MESSAGE,
  answerQuestion,
  finishRound,
  openQuestion,
  rateQuestion,
} from "../round-flow";
import { dataId, flagFor, removeFlag, saveFlag } from "../storage";
import type { Answer, Round, RoundQuestion } from "../types";

const RATING_LABELS: Record<Rating, string> = {
  again: "Wrong",
  guessed: "Guessed",
  unsure: "Unsure",
  sure: "Sure",
};
const SELF_RATINGS = RATINGS.filter((rating) => rating !== "again");
const VERDICT_SHARE_FROM_TOP = 0.35; // how far down the visible area the verdict lands
const MAX_MARKS = 60; // more questions than this get a plain bar

// One thin segment per question, centred, the same for every round whatever its length. Right and wrong are told by
// shape too (a wrong one is taller and hatched), not by colour alone.
function Progress({ round }: { round: Round }) {
  const total = round.questions.length;
  if (total > MAX_MARKS) return <Bar percent={percent(countCompleted(round), total)} />;
  const states = answerStates(round);
  const right = states.filter((value) => value === "right").length;
  const wrong = states.filter((value) => value === "wrong").length;
  return (
    <div
      className="progress-marks"
      role="img"
      aria-label={`Progress: ${right + wrong} of ${total} answered, ${right} right, ${wrong} wrong`}
    >
      {states.map((value, index) => (
        <span
          key={index}
          className={`segment ${value}${index === round.currentIndex ? " current" : ""}`}
        />
      ))}
    </div>
  );
}

// "Report a problem": lets the learner flag a question they doubt, with a short note
function FlagBox({ round, question }: { round: Round; question: RoundQuestion }) {
  const { state, dispatch } = useApp();
  const flag = flagFor(dataId(round.catalog), question.id);
  const [note, setNote] = useState(flag?.note ?? "");

  if (state.isEditingFlag) {
    return (
      <div className="flag-box editing">
        <label className="why-title" htmlFor="flag-note">
          What seems wrong with this question?
        </label>
        <textarea
          id="flag-note"
          rows={3}
          autoFocus
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="For example: answer B also seems right, or the explanation contradicts the docs"
        />
        <div className="button-row">
          <button
            className="button"
            type="button"
            onClick={() => {
              saveFlag(dataId(round.catalog), question.id, note.trim());
              dispatch({ type: "setEditingFlag", isEditing: false });
            }}
          >
            Save report
          </button>
          <button
            className="button ghost"
            type="button"
            onClick={() => dispatch({ type: "setEditingFlag", isEditing: false })}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }
  if (flag) {
    return (
      <div className="flag-box reported">
        <p>
          <Icon name="flag" />
          <span>
            <strong>Reported</strong>
            {flag.note ? `: ${flag.note}` : ""}
          </span>
        </p>
        <div className="button-row">
          <button
            className="button ghost"
            type="button"
            onClick={() => {
              setNote(flag.note);
              dispatch({ type: "setEditingFlag", isEditing: true });
            }}
          >
            Edit note
          </button>
          <button
            className="button ghost"
            type="button"
            onClick={() => {
              removeFlag(dataId(round.catalog), question.id);
              dispatch({ type: "roundChanged" });
            }}
          >
            Remove report
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flag-box">
      <button
        className="link-button"
        type="button"
        onClick={() => {
          setNote("");
          dispatch({ type: "setEditingFlag", isEditing: true });
        }}
      >
        <Icon name="flag" />
        Report a problem with this question
      </button>
    </div>
  );
}

interface FeedbackProps {
  round: Round;
  question: RoundQuestion;
  answer: Answer;
  isFresh: boolean;
  isRating: boolean; // a right answer waits for its rating, asked here under the explanation
  onRate: (rating: Rating) => void;
}

// "How well did you know it?": the rating completes a right answer and moves its box. It comes before the
// explanation, so it is on screen without scrolling and is not coloured by what the explanation says.
function RatingChoice({ onRate }: { onRate: (rating: Rating) => void }) {
  return (
    <div className="rating-group" role="group" aria-labelledby="rating-prompt">
      <p className="rating-prompt" id="rating-prompt">
        How well did you know it?
      </p>
      <div className="rating-buttons">
        {SELF_RATINGS.map((rating) => (
          <button
            key={rating}
            className={`button rating ${rating}`}
            type="button"
            data-action="rate"
            data-rating={rating}
            onClick={() => onRate(rating)}
          >
            {RATING_LABELS[rating]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Feedback({ round, question, answer, isFresh, isRating, onRate }: FeedbackProps) {
  const index = round.questions.indexOf(question);
  const comesBack = round.repeatWrong && question.repeatNumber < CONFIG.MAX_REPEATS && index !== -1;
  return (
    <section
      className={`feedback ${answer.isCorrect ? "correct" : "wrong"}${isFresh ? " fresh" : ""}`}
      id="feedback"
      tabIndex={-1}
    >
      <h3 className="verdict">
        <Icon name={answer.isCorrect ? "check" : "cross"} />
        {answer.isCorrect ? "Correct" : "Not quite"}
      </h3>
      {isRating ? <RatingChoice onRate={onRate} /> : null}
      <AnswerExplanation
        catalog={round.catalog}
        question={question}
        selected={answer.selected}
        showOptionText
      />
      {answer.rating ? (
        <p className="rating-note">
          {answer.isCorrect ? `Rated: ${RATING_LABELS[answer.rating]}` : "Counted as wrong."}
        </p>
      ) : null}
      {question.isRepeat ? (
        <p className="rating-note">
          Repeat {question.repeatNumber} of {CONFIG.MAX_REPEATS}: it does not count towards your
          score.
        </p>
      ) : null}
      {!answer.isCorrect ? (
        <p className="rating-note">
          {comesBack
            ? `This question comes back at the end of the round (repeat ${question.repeatNumber + 1} of ${CONFIG.MAX_REPEATS}).`
            : "It comes back in a later round."}
        </p>
      ) : null}
      <FlagBox round={round} question={question} />
    </section>
  );
}

// Brings the verdict into view with the end of the options still above it, so the chosen and the right option
// stay in sight. Does nothing when the verdict is already fully visible (short questions).
function scrollVerdictIntoView(feedback: HTMLElement): void {
  const verdict = feedback.querySelector<HTMLElement>(".verdict") ?? feedback;
  const bottomOf = (selector: string) =>
    document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0;
  const top = Math.max(bottomOf(".topbar"), bottomOf(".site-bar"));
  const bottom =
    document.querySelector(".action-bar")?.getBoundingClientRect().top ?? window.innerHeight;
  const rect = verdict.getBoundingClientRect();
  if (rect.top >= top && rect.bottom <= bottom) return;
  window.scrollTo(0, window.scrollY + rect.top - top - (bottom - top) * VERDICT_SHARE_FROM_TOP);
}

export function QuestionScreen() {
  const { state, dispatch, pauseRunAndLeave, showToast, announce } = useApp();
  const { round, pendingSelection, isFresh, settings } = state;
  useQuestionShortcuts(round !== null && state.view === "question");

  const index = round?.currentIndex ?? 0;
  const answer = round?.answers[index];
  useEffect(() => {
    if (!isFresh || !answer) return;
    const feedback = document.getElementById("feedback");
    if (feedback) {
      scrollVerdictIntoView(feedback);
      feedback.focus({ preventScroll: true });
    }
    announce(answer.isCorrect ? "Correct." : "Not quite.");
    // only when an answer was just given
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFresh, state.revision]);

  if (!round) return null;
  const question = round.questions[index];
  if (!question) return null;
  const currentRound = round;
  const isRating = needsRating(round, index);
  const isLast = index === round.questions.length - 1;
  const required = requiredSelections(question);
  const needsCheck = required > 1 || settings.checkFirst;
  const pending = needsCheck ? pendingSelection : null;

  function submit(selected: number[]) {
    const isStored = answerQuestion(currentRound, index, selected);
    if (isStored === null) return;
    dispatch({ type: "setPending", selection: [] });
    dispatch({ type: "roundChanged", isFresh: true });
    if (!isStored) showToast(SAVE_ERROR_MESSAGE);
  }

  function chooseOption(optionIndex: number) {
    if (isAnswered(currentRound, index) || !question) return;
    if (!needsCheck) {
      submit([optionIndex]);
      return;
    }
    dispatch({
      type: "setPending",
      selection: toggleSelection(question, pendingSelection, optionIndex),
    });
  }

  function rate(rating: Rating) {
    const isStored = rateQuestion(currentRound, index, rating);
    if (isStored === null) return;
    dispatch({ type: "roundChanged" });
    if (!isStored) showToast(SAVE_ERROR_MESSAGE);
  }

  function goTo(target: number) {
    openQuestion(currentRound, target);
    dispatch({ type: "goToQuestion", index: target });
  }

  function next() {
    if (!isLast) {
      goTo(index + 1);
      return;
    }
    const outcome = finishRound(currentRound);
    if (!outcome.isStored) showToast(SAVE_ERROR_MESSAGE);
    dispatch({
      type: "finishRound",
      finished: { round: currentRound, results: outcome.results, boxes: outcome.boxes },
    });
  }

  // Same toast as leaving by Back: a notice would sit at the end of Home, out of view on a phone
  function pause() {
    pauseRunAndLeave(true);
  }

  let main;
  if (!answer && needsCheck) {
    main = (
      <button
        className="button"
        type="button"
        data-action="check-answer"
        disabled={pendingSelection.length !== required}
        onClick={() => submit(pendingSelection)}
      >
        Check answer
      </button>
    );
  } else {
    main = (
      <button
        className="button"
        type="button"
        data-action="next"
        disabled={!isCompleted(round, index)}
        onClick={next}
      >
        {isLast ? "Show results" : "Next"}
        {isLast ? null : <Icon name="next" />}
      </button>
    );
  }

  return (
    <>
      <section className="screen with-action-bar">
        <h1 className="sr-only">
          Question {index + 1} of {round.questions.length}
        </h1>
        <div className="topbar">
          <button
            className="pause-button"
            type="button"
            aria-label="Pause and save progress"
            onClick={pause}
          >
            <Icon name="pause" />
            <span>Pause</span>
          </button>
          <Progress round={round} />
          <button
            className="counter-button"
            type="button"
            aria-label={`Open overview, question ${index + 1} of ${round.questions.length}`}
            onClick={() => dispatch({ type: "setView", view: "overview" })}
          >
            <Icon name="grid" />
            {index + 1}/{round.questions.length}
          </button>
        </div>
        <div className="q-layout">
          <div className="q-side">
            <QuestionStem
              catalog={round.catalog}
              question={question}
              action={
                <BookmarkButton
                  key={question.id}
                  catalog={round.catalog}
                  questionId={question.id}
                />
              }
              chips={
                <>
                  <span className="chip" data-domain={question.domain}>
                    {question.domain}
                  </span>
                  {question.isRepeat ? (
                    <span className="chip repeat">
                      Repeat {question.repeatNumber}/{CONFIG.MAX_REPEATS}
                    </span>
                  ) : null}
                </>
              }
            />
            <SelectHint
              required={required}
              selectedCount={answer ? null : (pending?.length ?? 0)}
            />
            <KeyboardHint isRating={isRating} />
          </div>
          <div className="q-main">
            <div className="options" role="group" aria-label="Answer options">
              {question.options.map((_, optionIndex) => (
                <OptionButton
                  key={optionIndex}
                  question={question}
                  index={optionIndex}
                  answer={answer}
                  pending={pending}
                  onClick={() => chooseOption(optionIndex)}
                />
              ))}
            </div>
            {answer ? (
              <Feedback
                round={round}
                question={question}
                answer={answer}
                isFresh={isFresh}
                isRating={isRating}
                onRate={rate}
              />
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
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <Icon name="back" />
            Previous
          </button>
          {main}
        </div>
      </nav>
    </>
  );
}
