/* Study notes: one domain at a time, with a note per task statement, "Which one when?" tables and a checklist
   of small exercises. The checklist is stored in the browser (ccarf.practice.v1). */
import { useMemo, useState } from "react";
import { TopicQuestion } from "../components/TopicQuestion";
import { BackLink, Choice } from "../components/parts";
import { DOMAINS, DOMAIN_NAMES, type Domain } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { extrasOf } from "../data/learn-extra";
import { TASK_PREFIX, catalogForTask } from "../focus";
import { useStartRound } from "../hooks/use-start-round";
import { neighboursOf } from "../learn-nav";
import { formatCheckedDate } from "../lib/format";
import { noteDomainOf } from "../search";
import { loadPractice, setPracticeDone } from "../storage";
import type { BuildIt, DeepDive, StudyTable, StudyTopic } from "../types";

const DEFAULT_DOMAIN: Domain = "D1";
const STORAGE_FULL_MESSAGE = "Could not save. This browser has no storage space left.";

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
                  {header}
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

function DeepDiveBlock({ deepDive }: { deepDive: DeepDive }) {
  return (
    <details className="learn-extra">
      <summary>Deep dive</summary>
      {deepDive.sections.map((section) => (
        <div key={section.heading}>
          <h4 className="learn-extra-heading">{section.heading}</h4>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      ))}
      <p className="hint">Checked against the docs of {formatCheckedDate(deepDive.checked)}.</p>
    </details>
  );
}

function BuildItBlock({ buildIt }: { buildIt: BuildIt }) {
  return (
    <div className="learn-extra-build">
      <h3 className="learn-sub">Build it</h3>
      <p>{buildIt.goal}</p>
      <p className="hint">About {buildIt.minutes} minutes. After this you can:</p>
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
    </div>
  );
}

interface TopicProps {
  topic: StudyTopic;
  isOpen: boolean;
  questionCount: number;
  onPractice: () => void;
  onOpenTopic: (id: string) => void;
}

function Topic({ topic, isOpen, questionCount, onPractice, onOpenTopic }: TopicProps) {
  const extras = extrasOf(topic.id);
  const { previous, next } = neighboursOf(topic.id, LEARN);
  return (
    <details className="learn-topic" id={`topic-${topic.id}`} open={isOpen || undefined}>
      <summary>
        <span className="topic-number">{topic.id}</span>
        <span>{topic.title}</span>
      </summary>
      <ul>
        {topic.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      {topic.current ? (
        <p className="notice learn-current">
          <strong>Current state.</strong> {topic.current}
        </p>
      ) : null}
      <h3 className="learn-sub">Exam traps</h3>
      <p className="hint">Answers that sound right but are not:</p>
      <ul className="trap-list">
        {topic.traps.map((trap) => (
          <li key={trap.wrong}>
            <strong>{trap.wrong}</strong> {trap.why}
          </li>
        ))}
      </ul>
      {extras?.deepDive ? <DeepDiveBlock deepDive={extras.deepDive} /> : null}
      {extras?.buildIt ? <BuildItBlock buildIt={extras.buildIt} /> : null}
      {questionCount > 0 ? <TopicQuestion taskId={topic.id} /> : null}
      {topic.docs.length > 0 ? (
        <p className="hint">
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
          Practice {topic.id}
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
    </details>
  );
}

export function LearnScreen({ taskId }: { taskId: string | null }) {
  const { state, taskStatements, navigate } = useApp();
  const startRound = useStartRound();
  const [domain, setDomain] = useState<Domain>(
    () => (taskId ? noteDomainOf(taskId, LEARN) : null) ?? DEFAULT_DOMAIN,
  );
  const [practice, setPractice] = useState(loadPractice);
  const notes = LEARN[domain];

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const topic of notes.topics) {
      const found = catalogForTask(topic.id, state.catalogs, taskStatements);
      if (found) result[topic.id] = found.count;
    }
    return result;
  }, [notes, state.catalogs, taskStatements]);

  function practiceTopic(id: string) {
    const found = catalogForTask(id, state.catalogs, taskStatements);
    if (found) startRound(found.catalog, TASK_PREFIX + id, state.settings.length, "mixed");
  }

  // The page is not drawn from storage again: a failed save leaves the box as it was
  function togglePractice(id: string, isDone: boolean) {
    if (!setPracticeDone(id, isDone)) {
      window.alert(STORAGE_FULL_MESSAGE);
      return;
    }
    setPractice(loadPractice());
  }

  const doneCount = notes.practice.filter((item) => practice[item.id] !== undefined).length;

  return (
    <section className="screen">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">Study notes</h1>
      <div className="choice-group" role="group" aria-label="Domain">
        {DOMAINS.map((item) => (
          <Choice
            key={item}
            label={item}
            isSelected={item === domain}
            onSelect={() => setDomain(item)}
          />
        ))}
      </div>
      <div className="domain-card" data-domain={domain}>
        <h2 className="domain-card-title">
          {domain} · {DOMAIN_NAMES[domain]}
        </h2>
        <p className="hint domain-card-body">
          Short notes written by AI from the official docs of {formatCheckedDate(notes.checked)},
          with a link for every topic. They are not independently reviewed and they do not replace
          the Exam Guide or the docs. Check anything you doubt at the source.
        </p>
      </div>
      <h2>Task statements</h2>
      <div className="topic-list">
        {notes.topics.map((topic) => (
          <Topic
            key={topic.id}
            topic={topic}
            isOpen={topic.id === taskId}
            questionCount={counts[topic.id] ?? 0}
            onPractice={() => practiceTopic(topic.id)}
            onOpenTopic={(id) => navigate({ name: "learn", taskId: id })}
          />
        ))}
      </div>
      <h2>Which one when?</h2>
      {notes.guides.map((guide) => (
        <GuideTable guide={guide} key={guide.title} />
      ))}
      <h2>Build it once</h2>
      <p className="hint">
        The exam asks for decisions in a practical setting. Doing each of these once makes the
        questions easier.{" "}
        <strong id="practice-count">
          {doneCount} of {notes.practice.length} done
        </strong>
        .
      </p>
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
    </section>
  );
}
