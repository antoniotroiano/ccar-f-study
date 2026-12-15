/* Help page. The sections after the first two are folded, so the page is a list of titles.
   The numbers in the text come from the config, so they cannot drift from the app. */
import { useState, type ReactNode } from "react";
import { catalogPromptText, catalogTemplateText } from "../catalog-template";
import { IMPORT_LIMITS } from "../catalog-import";
import { BackLink } from "../components/parts";
import { CONFIG, EXAM, TASK_MIN_ANSWERS } from "../config";
import { useApp } from "../context";
import { EXAM_SCENARIO_COUNT } from "../exam";
import { copyText } from "../lib/clipboard";
import { downloadText } from "../lib/download";
import { APP_VERSION } from "../version";

const OPEN_SECTIONS = 2;
const BYTES_PER_MEGABYTE = 1024 * 1024;

const SHORTCUTS: [string, string][] = [
  ["Letters (A, B, C …)", "Choose an answer"],
  ["1 / 2 / 3", "Rate Guessed, Unsure or Sure"],
  ["Enter", "Check the answer or continue (it never rates: use 1, 2 or 3)"],
  ["← / →", "Previous or next question"],
];

const FIELDS: [string, string, ReactNode][] = [
  ["id", "yes", "Letters, digits, - and _. It never changes. Progress is stored under it."],
  ["title", "yes", "Name on the start page."],
  ["description, basedOn", "no", "Short texts for the start page."],
  [
    "createdAt, sourcesCheckedAt",
    "no",
    "Dates like 2026-10-20. The check date is shown next to the sources.",
  ],
  [
    "scenarios",
    "no",
    "Background stories with id, title and description. A question points to one with scenario.",
  ],
  [
    "questions[].id",
    "yes",
    "Unique in the catalog. Do not change it later, or the progress of that question is lost.",
  ],
  [
    "domain",
    "yes",
    "D1 to D5. The statistics group by it. For other topics use D1 to D5 as five groups of your own.",
  ],
  ["question", "yes", "The question text. For two correct answers end with (Select 2)."],
  [
    "options",
    "yes",
    `2 to ${IMPORT_LIMITS.MAX_OPTIONS} texts. 4 is usual, 5 for Select 2. The app shuffles them.`,
  ],
  ["correct", "yes", "Positions of the correct options, counted from 0. [1] or [1, 3]."],
  ["explanation", "no", "Why the correct answer is right."],
  [
    "optionExplanations",
    "no",
    "One text per option, same order as options. Shown for wrong choices.",
  ],
  ["source, docs", "no", "label, url and quote. Links must start with http:// or https://."],
];

interface SectionProps {
  title: string;
  isOpen: boolean;
  children: ReactNode;
}

function HelpSection({ title, isOpen, children }: SectionProps) {
  if (isOpen) {
    return (
      <>
        <h2>{title}</h2>
        {children}
      </>
    );
  }
  return (
    <details className="help-section">
      <summary>
        <h2>{title}</h2>
      </summary>
      {children}
    </details>
  );
}

export function HelpScreen() {
  const { navigate, showToast } = useApp();
  const [prompt] = useState(catalogPromptText);

  async function copyPrompt() {
    const isCopied = await copyText(prompt);
    showToast(
      isCopied
        ? "Prompt copied."
        : "Copying is blocked here. Select the text in the box and copy it by hand.",
    );
  }

  const promptButton = (
    <button className="button secondary" type="button" onClick={() => void copyPrompt()}>
      Copy prompt for an AI
    </button>
  );

  const sections: [string, ReactNode][] = [
    [
      "What this app does",
      <>
        <p>
          This app helps you prepare for the Claude Certified Architect – Foundations exam. You
          practise in short rounds, see the explanation after every answer, and the app remembers
          which questions you find hard.
        </p>
        <p className="hint">
          It is an unofficial learning aid and not affiliated with Anthropic. The core catalog was
          drafted by AI from the official Exam Guide. A script checks that each source quote appears
          in the guide, but no person has reviewed the questions, so a question can still contain a
          mistake. Use "Report a problem" on a question you doubt.
        </p>
        <p className="hint">
          After you answer, a line under the explanation shows the review state of the question.
          "Second AI review of &lt;date&gt;: no objections" means a second AI pass compared the
          question with the docs and found nothing to object to. It is not a check by a person, and
          the AI can be wrong too. "Not independently checked yet" means no such pass has happened.
        </p>
      </>,
    ],
    [
      "Quick start",
      <>
        <ol>
          <li>
            Press <strong>Practice</strong> on a catalog and start a round. After each answer you
            see why it is right or wrong.
          </li>
          <li>
            Rate each right answer <strong>Guessed</strong>, <strong>Unsure</strong> or{" "}
            <strong>Sure</strong>. Wrong and guessed questions come back.
          </li>
          <li>
            Not sure where to begin? Take the <strong>Diagnostic</strong>: it is the main button on
            the start page until you have answered your first question.
          </li>
          <li>
            Use <strong>Practice my mistakes</strong> and the <strong>Notes</strong> to close the
            gaps, and try an <strong>exam simulation</strong> before the real one.
          </li>
          <li>
            Export a <strong>backup</strong> now and then (in Settings).
          </li>
        </ol>
        <p className="hint">The sections below are folded. Tap a title to open it.</p>
      </>,
    ],
    [
      "Notes",
      <>
        <p>
          The Notes link (bottom bar on a phone, top bar on wider screens) opens short notes for the
          30 task statements of the Exam Guide, one domain at a time. Each task statement has key
          points, exam traps (answers that sound right but are not), the current state of the docs
          where it matters, links to the docs, a collapsible deep dive, a Build it exercise, one
          practice question that is never saved, and a Practice button for its questions. Each
          domain also has a "Which one when?" table and a Build it once checklist of small
          exercises. The checklist is saved in this browser.
        </p>
        <p className="hint">
          The notes were written by AI from the official docs and are not independently reviewed.
          They do not replace the Exam Guide or the docs.
        </p>
      </>,
    ],
    [
      "Cards",
      <>
        <p>
          The Cards link (behind More on a phone, in the top bar on wider screens) opens cards for
          plain facts, such as lists and names. Choose All or a domain, press Start, read the
          question, press Show answer, then Again or Got it. Again brings the card back later in the
          same session. With a keyboard, Space or Enter shows the answer, then 1 or the left arrow
          means Again and 2 or the right arrow means Got it (the digits follow the letter and digit
          shortcuts in Settings). At the end you see how many cards needed another look.
        </p>
        <p className="hint">
          Nothing is saved: closing the screen starts over. The cards were written by AI from the
          official docs and are not independently reviewed.
        </p>
      </>,
    ],
    [
      "Diagnostic and search",
      <ul>
        <li>
          <strong>Diagnostic</strong> (start page and Practice page) is a round of{" "}
          {CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains. The result names the domains
          to practise first, with a Practice button for each. It is a rough guide, not a
          measurement. The last result is saved on the Diagnostic page.
        </li>
        <li>
          <strong>Search</strong> (top bar, or behind More on a phone; the / key opens it) finds
          words in the study notes and in the explanations of the questions.
        </li>
      </ul>,
    ],
    [
      "Learning rounds",
      <ul>
        <li>
          Choose a catalog and press Practice. The page suggests a first step (the Diagnostic, or
          the domain you should practise next). Or pick 5, 10, 15 or 20 questions and, under Focus,
          one domain or scenario. A paused round shows Resume round at the top.
        </li>
        <li>
          After each answer you see why it is right or wrong and where the question comes from.
        </li>
        <li>
          A wrong answer is rated Wrong automatically. After a right answer you rate it:{" "}
          <strong>Guessed</strong> (luck: counts as wrong, back to box 1), <strong>Unsure</strong>{" "}
          (counts as right, keeps its box) or <strong>Sure</strong> (counts as right, up one box).
        </li>
        <li>
          There are five boxes. A new question starts in box 1, and box {CONFIG.SAFE_BOX} or 5
          counts as safe in the statistics. The next round takes questions from low boxes first and
          mixes in new ones.
        </li>
        <li>
          Repeat wrong questions (switch on the Practice page, off by default): a wrong question
          comes back at the end of the round, up to {CONFIG.MAX_REPEATS} times. Repeats do not count
          towards your score.
        </li>
        <li>
          Practice my mistakes (button on the Practice page, for the chosen focus) starts a round
          with only the questions in box 1: answered wrong or guessed, or right but rated Unsure on
          the first try. A question leaves box 1 when you answer it right and rate it Sure.
        </li>
        <li>
          Scenario (Practice page, Focus, By scenario) starts a round with only the questions of one
          of the six scenarios of the Exam Guide. The real exam picks 4 of the 6 at random, so
          practise all of them. Domain and scenario are one choice: picking one replaces the other.
        </li>
        <li>
          By task statement (Practice page, under your domains) shows the rate for each of the 30
          task statements of the Exam Guide, from {TASK_MIN_ANSWERS} answers. Every task statement
          has only a few questions, so one wrong answer moves the value a lot.
        </li>
        <li>
          Practice weak domains (Practice page, catalogs with more than one domain) starts a round
          with questions only from the domains marked weak: below {CONFIG.WEAK_THRESHOLD} % over
          your last answers, with at least {CONFIG.MIN_ANSWERS} answers. The button is grey while no
          domain is weak.
        </li>
        <li>
          Check before answering (switch on the Practice page): tapping an answer only selects it,
          and it counts when you press Check answer. Useful on a phone, where a slipped tap would
          count.
        </li>
        <li>
          Pause saves your round. You can resume it later, also after closing the page. The grid
          button next to the counter opens the overview of the round.
        </li>
      </ul>,
    ],
    [
      "Exam simulation",
      <>
        <p>
          The exam sits behind <strong>Mock exam</strong> on the Practice page. Under Options choose
          one of three modes. <strong>Timed · {EXAM.MINUTES} min</strong> is like the real exam.{" "}
          <strong>No time limit</strong> has no clock and no feedback until you submit.{" "}
          <strong>Review each answer</strong> has no clock either, and after each answer you check
          it and see the explanation. Only timed exams count for the ready indicator. A timed exam
          shows a pace hint, and the result shows where the time went.
        </p>
        <p>
          Catalogs with enough questions offer an exam: {EXAM.QUESTIONS} questions in {EXAM.MINUTES}{" "}
          minutes, drawn by domain weight as in the Exam Guide, without feedback until you submit.
          You can go back, change answers, mark questions and pause (the real exam cannot be
          paused). When time runs out, the exam is submitted automatically. Wrong answers go to box
          1.
        </p>
        <p>
          The <strong>scenario exam</strong> works like the real one: it picks {EXAM_SCENARIO_COUNT}{" "}
          of the scenarios at random and draws all questions from them. The split by domain follows
          the weights as far as the chosen scenarios have enough questions of a domain, so it can
          differ from the normal exam.
        </p>
        <p className="hint">
          The pass line of {EXAM.PASS_PERCENT} % is only an approximation of the real score of 720
          out of 1000 points.
        </p>
      </>,
    ],
    [
      "Stats and weak areas",
      <p>
        Stats show your rate for the last {CONFIG.LAST_ANSWERS_WINDOW} answers and for all answers,
        your rate per domain, how much of a catalog you have seen, your latest rounds and exams. A
        domain is a weak area when its rate is below {CONFIG.WEAK_THRESHOLD} % after at least{" "}
        {CONFIG.MIN_ANSWERS} answers. The ready indicator is only a guide based on this app's
        questions and no promise for the real exam.
      </p>,
    ],
    [
      "Exam date and the Back button",
      <p>
        In Settings you can enter your exam date. The start page then shows how many days are left.
        The Back button of your browser (and the swipe gesture on a phone) goes to the previous
        screen of the app. During a round or an exam it asks before it leaves, and the round or exam
        is paused so you can resume it.
      </p>,
    ],
    [
      "Settings",
      <ul>
        <li>
          <strong>Learning:</strong> round length, share of new questions, repeating wrong
          questions, check before answering, exam mode and exam date.
        </li>
        <li>
          <strong>Appearance and input:</strong> theme, text size, reduced motion and keyboard
          shortcuts.
        </li>
        <li>
          <strong>Your data:</strong> backup and restore, backup reminder, reported questions and
          the storage used.
        </li>
        <li>
          <strong>Catalogs:</strong> import your own catalog and remove imported ones.
        </li>
        <li>
          <strong>Danger zone:</strong> reset the progress of a catalog or delete all data.
        </li>
        <li>
          <strong>About:</strong> version and a check for a new version.
        </li>
      </ul>,
    ],
    [
      "Your data and backup",
      <>
        <p>
          Everything stays in this browser on this device. Nothing is sent to a server. Phone and
          laptop have separate progress. Clearing the browser data deletes your progress. "Reset
          progress" on a catalog page deletes it for that catalog.
        </p>
        <p>
          In Settings, under Your data, <strong>Export progress</strong> saves a backup file with
          your progress, answer history, rounds, exams, reports and imported catalogs.{" "}
          <strong>Restore from backup</strong> merges such a file into the browser you are using:
          for a question that exists in both, the box of the newer answer is kept and the answers
          counted on each device are added up, and nothing is deleted. Use it to move your progress
          between phone and laptop, or to keep a copy.
        </p>
        <p className="hint">
          Paused rounds, a running exam, the theme and your last round settings are not part of the
          backup. On an iPhone, a page saved to the home screen has its own storage, separate from
          Safari: use Export and Restore to move your progress into it.
        </p>
      </>,
    ],
    [
      "Install on your phone",
      <>
        <p>
          You can add the app to your home screen so it opens like a normal app, in full screen and
          with its own icon. After the first visit it also opens without a connection. This works
          when the app is opened from a web address (https), not from a file. On a phone a bar at
          the bottom takes you to Home, Practice, Notes and Stats; More opens Cards, Search, Help
          and Settings. The bar is hidden during a round and an exam.
        </p>
        <ul>
          <li>
            <strong>iPhone (Safari):</strong> tap the Share button, then Add to Home Screen.
          </li>
          <li>
            <strong>Android (Chrome):</strong> open the browser menu, then Install app or Add to
            Home screen.
          </li>
          <li>
            <strong>Computer (Chrome or Edge):</strong> click the install icon at the right end of
            the address bar.
          </li>
        </ul>
        <p className="hint">
          An installed app on the iPhone has its own storage, separate from Safari. Export your
          progress before you install and restore it in the installed app. After an update of the
          app, close and reopen it once to get the new version.
        </p>
      </>,
    ],
    [
      "Keyboard",
      <>
        <table className="help-table">
          <tbody>
            {SHORTCUTS.map(([keys, action]) => (
              <tr key={keys}>
                <th scope="row">{keys}</th>
                <td>{action}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          The light and dark theme can be switched at the top right of every page.
        </p>
      </>,
    ],
    [
      "Use your own questions",
      <>
        <p>
          Make a catalog from your own notes or material and practise it like the built-in ones. It
          stays in this browser.
        </p>
        <ol>
          <li>
            Download the template, or copy the prompt and give it to an AI together with your
            material.
          </li>
          <li>Read the questions it wrote, then save the result as a file ending in .json.</li>
          <li>
            Press <strong>Import catalog</strong> in Settings and choose the file. The app checks it
            and names every problem.
          </li>
        </ol>
        <div className="button-row">
          <button
            className="button"
            type="button"
            onClick={() => downloadText("catalog-template.json", catalogTemplateText())}
          >
            Download template (JSON)
          </button>
          {promptButton}
        </div>
        <p className="hint">
          In the prompt, replace <code>[LANGUAGE]</code>, <code>[NUMBER]</code> and the material at
          the end. An AI can make mistakes, so always read the questions before you use them. If
          Copy does not work, open the box below and copy the prompt by hand. The file is only read,
          nothing in it is run.
        </p>
        <details className="help-sub">
          <summary>File format and prompt text</summary>
          <h3>Fields</h3>
          <table className="help-table fields">
            <thead>
              <tr>
                <th>Field</th>
                <th>Needed</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map(([field, needed, meaning]) => (
                <tr key={field}>
                  <th scope="row">{field}</th>
                  <td>{needed}</td>
                  <td>{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hint">
            Limits: file up to {Math.round(IMPORT_LIMITS.MAX_FILE_BYTES / BYTES_PER_MEGABYTE)} MB,
            up to {IMPORT_LIMITS.MAX_QUESTIONS} questions per catalog. Browsers store about 5 MB per
            site, so very large catalogs may not fit.
          </p>
          <h3>The prompt</h3>
          <pre className="code-block" tabIndex={0}>
            {prompt}
          </pre>
          <div className="button-row">{promptButton}</div>
        </details>
      </>,
    ],
    [
      "About",
      <p>
        CCAR-F Study, version {APP_VERSION}. When a new version is published, the app shows a Reload
        button at the top. Your progress is kept.
      </p>,
    ],
  ];

  return (
    <section className="screen help">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">Help</h1>
      {sections.map(([title, body], index) => (
        <HelpSection title={title} isOpen={index < OPEN_SECTIONS} key={title}>
          {body}
        </HelpSection>
      ))}
    </section>
  );
}
