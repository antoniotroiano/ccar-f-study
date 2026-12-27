/* Help page: an intro and the quick start are open, the rest is folded under four group headings, so the page
   is a short list of titles. Names of places are links. The numbers in the text come from the config, so they
   cannot drift from the app. */
import { useState, type ReactNode } from "react";
import { catalogPromptText, catalogTemplateText } from "../catalog-template";
import { IMPORT_LIMITS } from "../catalog-import";
import { BackLink } from "../components/parts";
import { CONFIG, EXAM, TASK_MIN_ANSWERS } from "../config";
import { useApp } from "../context";
import { EXAM_SCENARIO_COUNT } from "../exam";
import { copyText } from "../lib/clipboard";
import { downloadText } from "../lib/download";
import { PRACTICE_ROUTE } from "../nav";
import type { Route } from "../router";
import { APP_VERSION } from "../version";

const BYTES_PER_MEGABYTE = 1024 * 1024;

const SHORTCUTS: [string, string][] = [
  ["Letters (A, B, C …)", "Choose an answer"],
  ["1 / 2 / 3", "Rate Guessed, Unsure or Sure"],
  ["Enter", "Check the answer or continue (it never rates: use 1, 2 or 3)"],
  ["← / →", "Previous or next question"],
  ["Space or Enter", "Cards and Glossary: show the answer"],
  ["1 or ←, 2 or →", "Cards: Again, Got it. Glossary: Didn’t know, Knew it"],
  ["/", "Open Search"],
];

const FIELDS: [string, string, ReactNode][] = [
  ["id", "yes", "Letters, digits, - and _. It never changes. Progress is stored under it."],
  ["title", "yes", "Name on Home."],
  ["description, basedOn", "no", "Short texts for Home."],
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

interface FoldedSectionProps {
  title: string;
  children: ReactNode;
}

// The title is plain text, not a heading: a heading inside a summary loses its role in screen readers
function FoldedSection({ title, children }: FoldedSectionProps) {
  return (
    <details className="help-section">
      <summary>
        <span className="help-title">{title}</span>
      </summary>
      {children}
    </details>
  );
}

interface HelpGroup {
  id: string;
  title: string;
  sections: [string, ReactNode][];
}

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView();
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

  // A name of a place in the text that leads there
  const page = (label: string, route: Route) => (
    <button className="link-button" type="button" onClick={() => navigate(route)}>
      {label}
    </button>
  );
  const practice = page("Practice", PRACTICE_ROUTE);
  const notes = page("Notes", { name: "learn", taskId: null });
  const cards = page("Cards", { name: "cards" });
  const glossary = page("Glossary", { name: "glossary" });
  const search = page("Search", { name: "search" });
  const settings = page("Settings", { name: "settings" });
  const stats = page("Stats", { name: "stats" });
  const diagnostic = page("Diagnostic", { name: "diagnostic" });

  const promptButton = (
    <button className="button secondary" type="button" onClick={() => void copyPrompt()}>
      Copy prompt for an AI
    </button>
  );

  const groups: HelpGroup[] = [
    {
      id: "help-study",
      title: "Study",
      sections: [
        [
          "Start a round",
          <ul>
            <li>
              Choose a catalog and tap <strong>Practice</strong>. The page suggests a first step
              (the Diagnostic, or the domain you should practise next). Or pick 5, 10, 15 or 20
              questions and, under <strong>Focus</strong>, one domain or scenario. A paused round
              shows <strong>Resume round</strong> at the top.
            </li>
            <li>
              After each answer you see why it is right or wrong and where the question comes from.
            </li>
            <li>
              <strong>Pause</strong> saves your round. You can resume it later, also after closing
              the page. The grid button next to the counter opens the overview of the round.
            </li>
          </ul>,
        ],
        [
          "Rate your answers and the boxes",
          <ul>
            <li>
              A wrong answer is rated Wrong automatically. After a right answer you rate it:{" "}
              <strong>Guessed</strong> (luck: counts as wrong, back to box 1),{" "}
              <strong>Unsure</strong> (counts as right, keeps its box) or <strong>Sure</strong>{" "}
              (counts as right, up one box).
            </li>
            <li>
              There are five boxes. A new question starts in box 1, and box {CONFIG.SAFE_BOX} or 5
              counts as safe in the statistics. The next round takes questions from low boxes first
              and mixes in new ones.
            </li>
          </ul>,
        ],
        [
          "Choose what to practise",
          <ul>
            <li>
              <strong>Practice my mistakes</strong> (button on the Practice page, for the chosen
              focus) starts a round with only the questions in box 1: answered wrong or guessed, or
              right but rated Unsure on the first try. A question leaves box 1 when you answer it
              right and rate it Sure.
            </li>
            <li>
              <strong>Star</strong>: the star in the corner of a question (in a round, and in the
              review of a result) marks it for later. <strong>Practice starred</strong> (Practice
              page, shown once a question is starred) starts a round with only those questions, for
              the chosen focus. A star stays until you remove it, also after a right answer. It is
              saved in this browser and goes into the backup.
            </li>
            <li>
              <strong>Browse</strong> (Practice tab on a phone, Practice menu from 640 px up, and a
              link on the Questions page) lists every question with its right answer and
              explanation, by domain and task statement. Filter by Mistakes, Bookmarked or a domain,
              or search the text. Nothing you do there is counted, apart from the star.
            </li>
            <li>
              <strong>Scenario</strong> (Practice page, Focus, By scenario) starts a round with only
              the questions of one of the six scenarios of the Exam Guide. The real exam picks 4 of
              the 6 at random, so practise all of them. Domain and scenario are one choice: picking
              one replaces the other.
            </li>
            <li>
              <strong>By task statement</strong> (Practice page, under your domains) shows the rate
              for each of the 30 task statements of the Exam Guide, from {TASK_MIN_ANSWERS} answers.
              Every task statement has only a few questions, so one wrong answer moves the value a
              lot.
            </li>
            <li>
              <strong>Practice domains below target</strong> (Practice page, catalogs with more than
              one domain) starts a round with questions only from the domains below{" "}
              {CONFIG.WEAK_THRESHOLD} % over your last answers, with at least {CONFIG.MIN_ANSWERS}{" "}
              answers. The button appears only while a domain is below target.
            </li>
          </ul>,
        ],
        [
          "Round options",
          <ul>
            <li>
              <strong>Repeat wrong questions</strong> (switch on the Practice page, off by default):
              a wrong question comes back at the end of the round, up to {CONFIG.MAX_REPEATS} times.
              Repeats do not count towards your score.
            </li>
            <li>
              <strong>Check before answering</strong> (switch on the Practice page): tapping an
              answer only selects it, and it counts when you tap <strong>Check answer</strong>.
              Useful on a phone, where a slipped tap would count.
            </li>
          </ul>,
        ],
        [
          "Notes",
          <>
            <p>
              The {notes} link (bottom bar on a phone, top bar on wider screens) opens short notes
              for the 30 task statements of the Exam Guide, one domain at a time. Each task
              statement has key points, exam traps (answers that sound right but are not), the
              current state of the docs where it matters, links to the docs, a collapsible deep
              dive, a Build it exercise, one practice question that is never saved, and a Practice
              button for its questions. Each domain also has a "Which one when?" table and a Build
              it once checklist of small exercises. The checklist is saved in this browser.
            </p>
            <p className="hint">
              The notes were written by AI from the official docs and are not independently
              reviewed. They do not replace the Exam Guide or the docs.
            </p>
          </>,
        ],
        [
          "Practice menu",
          <>
            <p>
              {practice} leads to an overview of the ways to practise: Diagnostic, Questions and
              Mock exam under Test yourself, Browse, Cards and Glossary under Learn. On a phone the
              overview is the Practice tab. From 640 px up, the small arrow next to Practice in the
              top bar opens the same list as a menu. Open it with Enter, Space or the down arrow,
              move with the arrows, Home and End, and close it with Escape. Questions is the page
              with the round setup and the focus; Mock exam opens the same page on its exam setup.
            </p>
          </>,
        ],
        [
          "Cards",
          <>
            <p>
              The {cards} entry (in the Practice tab on a phone, in the Practice menu on wider
              screens) opens cards for plain facts, such as lists and names. Choose All or a domain
              and 5, 10 or all of its cards (mixed, 10 at first), tap Start, read the question, tap
              Show answer, then Again or Got it. Again brings the card back later in the same
              session. At the end you see how many cards needed another look. The keys are in the
              Keyboard section.
            </p>
            <p className="hint">
              Nothing is saved: closing the screen starts over. The cards were written by AI from
              the official docs and are not independently reviewed.
            </p>
          </>,
        ],
        [
          "Glossary",
          <>
            <p>
              The {glossary} entry (in the Practice tab on a phone, in the Practice menu on wider
              screens) lists the key terms of the exam by domain. Search, filter by domain and tap a
              term to read its definition, a line to remember and an example. Practise terms starts
              a round of 5 or 10 terms: see the term and recall its definition, or read the
              definition and name the hidden term. Then tap Knew it or Didn’t know. A term you did
              not know comes back up to two times in the round.
            </p>
            <p className="hint">
              The first answer of each term moves it between boxes 1 and 5, like a question. The
              five dots in the list show the box. The answers stay out of the statistics and have no
              due dates. The terms were written by AI from the official docs and are not
              independently reviewed.
            </p>
          </>,
        ],
        [
          "Diagnostic",
          <p>
            The {diagnostic} (Home and Practice page) is a round of {CONFIG.DIAGNOSTIC_QUESTIONS}{" "}
            questions across the domains. The result names the domains to practise first, with a
            Practice button for each. It is a rough guide, not a measurement. The last result is
            saved on the Diagnostic page.
          </p>,
        ],
        [
          "Search",
          <p>
            {search} (top bar, or behind More on a phone; the / key opens it) finds words in the
            notes and in the explanations of the questions. All words must appear. Your search stays
            when you open a result and come back.
          </p>,
        ],
        [
          "How reliable are the questions?",
          <>
            <p>
              The core catalog was drafted by AI from the official Exam Guide. A script checks that
              each source quote appears in the guide, but no person has reviewed the questions, so a
              question can still contain a mistake. Use "Report a problem" on a question you doubt.
            </p>
            <p>
              After you answer, a line under the explanation shows the review state of the question.
              "Second AI review of &lt;date&gt;: no objections" means a second AI pass compared the
              question with the docs and found nothing to object to. It is not a check by a person,
              and the AI can be wrong too. "Not independently checked yet" means no such pass has
              happened.
            </p>
          </>,
        ],
      ],
    },
    {
      id: "help-progress",
      title: "Exams and progress",
      sections: [
        [
          "Mock exam",
          <>
            <p>
              The exam is the <strong>Mock exam</strong> entry of Practice. Under Options choose one
              of three modes. <strong>Timed · {EXAM.MINUTES} min</strong> is like the real exam.{" "}
              <strong>No time limit</strong> has no clock and no feedback until you submit.{" "}
              <strong>Review each answer</strong> has no clock either, and after each answer you
              check it and see the explanation. Only timed exams count for the ready indicator. A
              timed exam shows a pace hint, and the result shows where the time went.
            </p>
            <p>
              Catalogs with enough questions offer an exam: {EXAM.QUESTIONS} questions in{" "}
              {EXAM.MINUTES} minutes, drawn by domain weight as in the Exam Guide, without feedback
              until you submit. You can go back, change answers, mark questions and pause (the real
              exam cannot be paused). When time runs out, the exam is submitted automatically. Wrong
              answers go to box 1.
            </p>
            <p>
              The <strong>scenario exam</strong> works like the real one: it picks{" "}
              {EXAM_SCENARIO_COUNT} of the scenarios at random and draws all questions from them.
              The split by domain follows the weights as far as the chosen scenarios have enough
              questions of a domain, so it can differ from the normal exam.
            </p>
            <p className="hint">
              The pass line of {EXAM.PASS_PERCENT} % is only an approximation of the real score of
              720 out of 1000 points.
            </p>
          </>,
        ],
        [
          "Stats, weak area and exam date",
          <>
            <p>
              {stats} shows your rate for the last {CONFIG.LAST_ANSWERS_WINDOW} answers and for all
              answers, your rate per domain, how much of a catalog you have seen, your latest rounds
              and exams. A domain is below target when its rate is below {CONFIG.WEAK_THRESHOLD} %
              after at least {CONFIG.MIN_ANSWERS} answers. The weak area is the lowest of these
              domains, the one to practise first. The map of the task statements shows the rate of
              each one: the stronger the colour, the higher the rate, and a red number with a mark
              is under the target. Choose a cell to practise it or read its note. Question type
              compares questions with one right answer and with two. The ready indicator is only a
              guide based on this app's questions and no promise for the real exam.
            </p>
            <p>
              In {settings} you can enter your exam date. Home then shows how many days are left.
            </p>
          </>,
        ],
        [
          "Badges",
          <>
            <p>
              The Badges block at the end of {stats} leads to your badges: milestones such as every
              question of a domain answered once, then in box 4 or higher, then in box 5. They are
              worked out from your answers whenever you open the page. Nothing is saved, so a badge
              can go away when your data changes, for example after a reset or when a question is
              added to the catalog.
            </p>
            <p className="hint">
              Badges do not count answers or days in a row, and a timed mock exam is the only exam
              that counts.
            </p>
          </>,
        ],
      ],
    },
    {
      id: "help-phone-data",
      title: "Phone and data",
      sections: [
        [
          "Install and use on your phone",
          <>
            <p>
              You can add the app to your home screen so it opens like a normal app, in full screen
              and with its own icon. After the first visit it also opens without a connection. This
              works when the app is opened from a web address (https), not from a file. On a phone a
              bar at the bottom takes you to Home, Practice, Notes and Stats; More opens Search,
              Help and Settings. The bar is hidden during a round and an exam.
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
                <strong>Computer (Chrome or Edge):</strong> click the install icon at the right end
                of the address bar.
              </li>
            </ul>
            <p>
              The Back button of your browser (and the swipe gesture on a phone) goes to the
              previous screen of the app. During a round or an exam it asks before it leaves, and
              the round or exam is paused so you can resume it.
            </p>
            <p className="hint">
              An installed app on the iPhone has its own storage, separate from Safari. Export your
              progress before you install and restore it in the installed app. After an update of
              the app, close and reopen it once to get the new version.
            </p>
          </>,
        ],
        [
          "Settings, data and backup",
          <>
            <p>
              {settings} (behind More on a phone) has the sections Learning, Appearance, Your data,
              Catalogs, Danger zone and About. Learning holds the round length, the share of new
              questions and the round and exam options. Appearance holds theme, text size, reduced
              motion and keyboard shortcuts.
            </p>
            <p>
              Everything stays in this browser on this device. Nothing is sent to a server. Phone
              and laptop have separate progress. Clearing the browser data deletes your progress.
              "Reset progress" on a catalog page deletes it for that catalog.
            </p>
            <p>
              Under Your data, <strong>Export backup</strong> saves a backup file with your
              progress, answer history, rounds, exams, reports and imported catalogs.{" "}
              <strong>Restore backup</strong> merges such a file into the browser you are using: for
              a question that exists in both, the box of the newer answer is kept and the answers
              counted on each device are added up, and nothing is deleted. Use it to move your
              progress between phone and laptop, or to keep a copy.
            </p>
            <p className="hint">
              Paused rounds, a running exam, the theme and your last round settings are not part of
              the backup.
            </p>
          </>,
        ],
        [
          "Keyboard (wider screens)",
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
          "About",
          <p>
            CCAR-F Study, version {APP_VERSION}. When a new version is published, the app shows a
            Reload button at the top. Your progress is kept.
          </p>,
        ],
      ],
    },
    {
      id: "help-own",
      title: "Own questions",
      sections: [
        [
          "Use your own questions",
          <>
            <p>
              Make a catalog from your own notes or material and practise it like the built-in ones.
              It stays in this browser.
            </p>
            <ol>
              <li>
                Download the template, or copy the prompt and give it to an AI together with your
                material.
              </li>
              <li>Read the questions it wrote, then save the result as a file ending in .json.</li>
              <li>
                Tap <strong>Import catalog</strong> in {settings} and choose the file. The app
                checks it and names every problem.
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
              In the prompt, replace <code>[LANGUAGE]</code>, <code>[NUMBER]</code> and the material
              at the end. An AI can make mistakes, so always read the questions before you use them.
              If Copy does not work, open the box below and copy the prompt by hand. The file is
              only read, nothing in it is run.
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
                Limits: file up to {Math.round(IMPORT_LIMITS.MAX_FILE_BYTES / BYTES_PER_MEGABYTE)}{" "}
                MB, up to {IMPORT_LIMITS.MAX_QUESTIONS} questions per catalog. Browsers store about
                5 MB per site, so very large catalogs may not fit.
              </p>
              <h3>The prompt</h3>
              <pre className="code-block" tabIndex={0}>
                {prompt}
              </pre>
            </details>
          </>,
        ],
      ],
    },
  ];

  return (
    <section className="screen help">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">
        <strong>Help</strong>
      </h1>
      <h2>What this app does</h2>
      <p>
        This app helps you prepare for the Claude Certified Architect – Foundations exam. You
        practise in short rounds, see the explanation after every answer, and the app remembers
        which questions you find hard.
      </p>
      <p className="hint">
        It is an unofficial learning aid and not affiliated with Anthropic. The questions were
        drafted by AI and no person has reviewed them (details under Study).
      </p>
      <h2>Quick start</h2>
      <ol>
        <li>
          Tap {practice} on a catalog and start a round. After each answer you see why it is right
          or wrong.
        </li>
        <li>
          Rate each right answer <strong>Guessed</strong>, <strong>Unsure</strong> or{" "}
          <strong>Sure</strong>. Wrong and guessed questions come back.
        </li>
        <li>
          Not sure where to begin? Take the {diagnostic}: it is the main button on Home until you
          have answered your first question.
        </li>
        <li>
          Use <strong>Practice my mistakes</strong> and the {notes} to close the gaps, and try a{" "}
          <strong>mock exam</strong> before the real one.
        </li>
        <li>
          Export a <strong>backup</strong> now and then (in {settings}).
        </li>
      </ol>
      <nav className="choice-group help-jump" aria-label="Help topics">
        {groups.map((group) => (
          <button className="choice" key={group.id} type="button" onClick={() => jumpTo(group.id)}>
            {group.title}
          </button>
        ))}
      </nav>
      {groups.map((group) => (
        <div key={group.id}>
          <h2 className="help-group" id={group.id}>
            {group.title}
          </h2>
          {group.sections.map(([title, body]) => (
            <FoldedSection title={title} key={title}>
              {body}
            </FoldedSection>
          ))}
        </div>
      ))}
    </section>
  );
}
