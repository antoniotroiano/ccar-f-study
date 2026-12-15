/* Study notes: one domain at a time, with a note per task statement, "Which one when?" tables and a checklist
   of small exercises. The checklist is stored in the browser (ccarf.practice.v1). */
import { useMemo, useState, type ReactNode } from "react";
import { NotesHead } from "../components/NotesHead";
import { TopicQuestion } from "../components/TopicQuestion";
import { DOMAINS, EXAM, type Domain } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { extrasOf } from "../data/learn-extra";
import { TASK_PREFIX, catalogForTask } from "../focus";
import { useStartRound } from "../hooks/use-start-round";
import { neighboursOf } from "../learn-nav";
import { formatCheckedDate } from "../lib/format";
import { notesProgress, statusLabel, topicStatuses, type TopicStatus } from "../notes-status";
import { noteDomainOf } from "../search";
import { computeStats } from "../stats";
import { loadPractice, setPracticeDone } from "../storage";
import type { BuildIt, DeepDive, StudyTable, StudyTopic } from "../types";

const DEFAULT_DOMAIN: Domain = "D1";
const JUMPS = [
  { id: "notes-guides", label: "Which one when?" },
  { id: "notes-checklist", label: "Hands-on checklist" },
];
const STORAGE_FULL_MESSAGE = "Could not save. This browser has no storage space left.";

// The address is a hash route, so a plain "#anchor" link would leave the page: scroll to the heading instead
function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView();
}

function GuideTable({ guide }: { guide: StudyTable }) {
  return (
    <div className="guide-block">
      <h3>{guide.title}</h3>
      <div className="table-wrap">
        <table className="guide-table">
          <thead>
            <tr>
              {guide.headers.map((header) => (
                <th scope="col" key={header}>
                  {header || <span className="sr-only">Aspect</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {guide.rows.map((row) => (
              <tr key={row.join("|")}>
                {row.map((cell, index) =>
                  index === 0 ? (
                    <th scope="row" key={cell}>
                      {cell}
                    </th>
                  ) : (
                    <td key={`${index}-${cell}`}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// A fold below the key points: a title, a short meta text and the content, closed at first
function Fold({
  title,
  meta,
  isWide = false,
  children,
}: {
  title: string;
  meta: string;
  isWide?: boolean; // long text: runs in two columns on a wide screen
  children: ReactNode;
}) {
  return (
    <details className="fold">
      <summary>
        <span>{title}</span>
        <small>{meta}</small>
      </summary>
      <div className={isWide ? "fold-body fold-wide" : "fold-body"}>{children}</div>
    </details>
  );
}

function DeepDiveBlock({ deepDive }: { deepDive: DeepDive }) {
  return (
    <Fold title="Deep dive" meta={`${deepDive.sections.length} sections`} isWide>
      {deepDive.sections.map((section) => (
        <div key={section.heading}>
          <h4 className="learn-extra-heading">{section.heading}</h4>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      ))}
      <p className="hint">Checked against the docs of {formatCheckedDate(deepDive.checked)}.</p>
    </Fold>
  );
}

function BuildItBlock({ buildIt }: { buildIt: BuildIt }) {
  return (
    <Fold title="Build it" meta={`About ${buildIt.minutes} minutes`} isWide>
      <p>{buildIt.goal}</p>
      <p className="hint">After this you can:</p>
      <ul>
        {buildIt.outcomes.map((outcome) => (
          <li key={outcome}>{outcome}</li>
        ))}
      </ul>
      <ol className="build-steps">
        {buildIt.steps.map((step) => (
          <li key={step.action}>
            <p>{step.action}</p>
            <p className="hint">
              <strong>Why:</strong> {step.why}
            </p>
            <p className="hint">
              <strong>You should see:</strong> {step.expected}
            </p>
            <details>
              <summary>Show hint</summary>
              <p>{step.hint}</p>
            </details>
          </li>
        ))}
      </ol>
    </Fold>
  );
}

interface TopicProps {
  topic: StudyTopic;
  isOpen: boolean;
  questionCount: number;
  hasGuides: boolean;
  status: TopicStatus;
  onPractice: () => void;
  onOpenTopic: (id: string) => void;
}

function Topic({
  topic,
  isOpen,
  questionCount,
  hasGuides,
  status,
  onPractice,
  onOpenTopic,
}: TopicProps) {
  const extras = extrasOf(topic.id);
  const { previous, next } = neighboursOf(topic.id, LEARN);
  return (
    <details className="learn-topic" id={`topic-${topic.id}`} open={isOpen || undefined}>
      <summary>
        <span className="topic-number">{topic.id}</span>
        <span className="topic-title">{topic.title}</span>
        <span className="topic-state">
          <span className="topic-bar" aria-hidden="true">
            <i
              style={{ width: `${status.questions ? (status.seen / status.questions) * 100 : 0}%` }}
            />
          </span>
          <span className={status.seen > 0 ? "is-seen" : undefined}>{statusLabel(status)}</span>
          {status.questions > 0 ? <span>· {status.questions} questions</span> : null}
        </span>
      </summary>
      <div className="topic-body">
        <div className="topic-points">
          <h3 className="learn-sub">Key points</h3>
          <ul>
            {topic.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        <div className="topic-traps">
          <h3 className="learn-sub">Exam traps</h3>
          <p className="hint">Answers that sound right but are not:</p>
          <ul className="trap-list">
            {topic.traps.map((trap) => (
              <li key={trap.wrong}>
                <span className="trap-tag">Trap</span>
                <strong>{trap.wrong}</strong>
                <span className="trap-why">{trap.why}</span>
              </li>
            ))}
          </ul>
          {topic.current ? (
            <p className="notice learn-current">
              <strong>Current state.</strong> {topic.current}
            </p>
          ) : null}
        </div>
        <div className="topic-folds">
          {extras?.deepDive ? <DeepDiveBlock deepDive={extras.deepDive} /> : null}
          {extras?.buildIt ? <BuildItBlock buildIt={extras.buildIt} /> : null}
          {questionCount > 0 ? (
            <Fold title="Try a question" meta={`${questionCount} available`}>
              <TopicQuestion taskId={topic.id} onPractice={onPractice} />
            </Fold>
          ) : null}
        </div>
        {hasGuides ? (
          <p className="hint">
            Choosing between options?{" "}
            <button className="link-button" type="button" onClick={() => jumpTo("notes-guides")}>
              See “Which one when?” for this domain
            </button>
          </p>
        ) : null}
        {topic.docs.length > 0 ? (
          <p className="hint topic-docs">
            Read more:{" "}
            {topic.docs.map((doc, index) => (
              <span key={doc.url}>
                {index > 0 ? " · " : null}
                <a
                  href={(doc.url ?? "").replace(/\.md$/, "")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {doc.label}
                </a>
              </span>
            ))}
          </p>
        ) : null}
        <div className="button-row">
          <button
            className="button secondary"
            type="button"
            disabled={questionCount === 0}
            onClick={onPractice}
          >
            Practice task {topic.id}
            {questionCount > 0 ? ` (${questionCount} questions)` : ""}
          </button>
        </div>
        <div className="topic-nav">
          {previous ? (
            <button className="link-button" type="button" onClick={() => onOpenTopic(previous.id)}>
              ← {previous.id} {previous.title}
            </button>
          ) : (
            <span />
          )}
          {next ? (
            <button className="link-button" type="button" onClick={() => onOpenTopic(next.id)}>
              {next.id} {next.title} →
            </button>
          ) : null}
        </div>
      </div>
    </details>
  );
}

export function LearnScreen({ taskId }: { taskId: string | null }) {
  const { state, taskStatements, navigate, updateSettings } = useApp();
  const startRound = useStartRound();
  const [domain, setDomain] = useState<Domain>(
    () =>
      (taskId ? noteDomainOf(taskId, LEARN) : null) ??
      DOMAINS.find((item) => item === state.settings.notesDomain) ??
      DEFAULT_DOMAIN,
  );
  const [practice, setPractice] = useState(loadPractice);
  const [saveFailed, setSaveFailed] = useState(false);
  const notes = LEARN[domain];

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const topic of notes.topics) {
      const found = catalogForTask(topic.id, state.catalogs, taskStatements);
      if (found) result[topic.id] = found.count;
    }
    return result;
  }, [notes, state.catalogs, taskStatements]);

  // The questions of the notes live in one catalog (the core one): its progress gives the state of each topic
  const { progress, statuses } = useMemo(() => {
    const topicIds = notes.topics.map((topic) => topic.id);
    const source = topicIds
      .map((id) => catalogForTask(id, state.catalogs, taskStatements))
      .find((found) => found !== null);
    const statements = source
      ? computeStats(source.catalog, { allCatalogs: state.catalogs, taskStatements }).statements
      : [];
    return {
      progress: notesProgress(topicIds, statements),
      statuses: topicStatuses(topicIds, statements),
    };
  }, [notes, state.catalogs, taskStatements]);

  function selectDomain(next: Domain) {
    setDomain(next);
    updateSettings({ notesDomain: next });
  }

  function practiceTopic(id: string) {
    const found = catalogForTask(id, state.catalogs, taskStatements);
    if (found) startRound(found.catalog, TASK_PREFIX + id, state.settings.length, "mixed");
  }

  // The page is not drawn from storage again: a failed save leaves the box as it was
  function togglePractice(id: string, isDone: boolean) {
    if (!setPracticeDone(id, isDone)) {
      setSaveFailed(true);
      return;
    }
    setSaveFailed(false);
    setPractice(loadPractice());
  }

  const doneCount = notes.practice.filter((item) => practice[item.id] !== undefined).length;

  return (
    <section className="screen notes-page" data-domain={domain}>
      <NotesHead
        domain={domain}
        progress={progress}
        weight={EXAM.DOMAIN_WEIGHTS[domain]}
        onSelectDomain={selectDomain}
        onBack={() => navigate({ name: "home" })}
      />
      <details className="notes-foot">
        <summary>About these notes</summary>
        <p>
          Short notes written by AI from the official docs of {formatCheckedDate(notes.checked)},
          with a link for every topic. They are not independently reviewed and they do not replace
          the Exam Guide or the docs. Check anything you doubt at the source.
        </p>
      </details>
      <nav className="notes-jump" aria-label="On this page">
        {JUMPS.map((jump) => (
          <button key={jump.id} type="button" onClick={() => jumpTo(jump.id)}>
            {jump.label}
          </button>
        ))}
      </nav>
      <h2 id="notes-topics">Task statements</h2>
      <div className="topic-list">
        {notes.topics.map((topic) => (
          <Topic
            key={topic.id}
            topic={topic}
            isOpen={topic.id === taskId}
            questionCount={counts[topic.id] ?? 0}
            hasGuides={notes.guides.length > 0}
            status={statuses[topic.id] as TopicStatus}
            onPractice={() => practiceTopic(topic.id)}
            onOpenTopic={(id) => navigate({ name: "learn", taskId: id })}
          />
        ))}
      </div>
      <h2 id="notes-guides">Which one when?</h2>
      {notes.guides.map((guide) => (
        <GuideTable guide={guide} key={guide.title} />
      ))}
      <h2 id="notes-checklist">Hands-on checklist</h2>
      <p className="hint">
        The exam asks for decisions in a practical setting. Doing each of these once makes the
        questions easier.
      </p>
      <p className="check-count">
        <strong id="practice-count">
          {doneCount} / {notes.practice.length} done
        </strong>
      </p>
      <div className="check-bar" aria-hidden="true">
        <i
          style={{
            width: `${notes.practice.length ? (doneCount / notes.practice.length) * 100 : 0}%`,
          }}
        />
      </div>
      <ul className="practice-list">
        {notes.practice.map((item) => (
          <li key={item.id}>
            <label className="practice-item">
              <input
                type="checkbox"
                checked={practice[item.id] !== undefined}
                onChange={(event) => togglePractice(item.id, event.target.checked)}
              />
              <span>{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
      {saveFailed ? (
        <p className="practice-error" role="alert">
          {STORAGE_FULL_MESSAGE}
        </p>
      ) : null}
    </section>
  );
}
