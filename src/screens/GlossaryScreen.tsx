/* The glossary: look terms up, then practise them. List, setup, round and end are one screen, and the round lives only
   here. The first answer of each term is saved as a box in the progress (nothing goes into the statistics). */
import { useMemo, useState } from "react";
import { GlossaryEnd } from "../components/GlossaryEnd";
import { GlossaryList } from "../components/GlossaryList";
import { GlossaryNav } from "../components/GlossaryNav";
import { GlossaryRun } from "../components/GlossaryRun";
import { GlossarySetup, type GlossarySetupChoice } from "../components/GlossarySetup";
import { BackLink } from "../components/parts";
import { DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import { GLOSSARY } from "../data/glossary";
import { PRACTICE_ROUTE } from "../nav";
import {
  answerTerm,
  glossaryCounts,
  glossaryCountLabel,
  glossaryProgress,
  groupTerms,
  isFirstAnswer,
  isRoundDone,
  searchTerms,
  startGlossaryRound,
  termsForFilter,
  type GlossaryFilter,
  type GlossaryRound,
} from "../glossary";
import { useMediaQuery } from "../hooks/use-media-query";
import { recordTermAnswer } from "../glossary-flow";
import { SAVE_ERROR_MESSAGE } from "../round-flow";
import { loadProgress } from "../storage";

const WIDE_QUERY = "(min-width: 1024px)";

type View = "list" | "setup" | "round";

const DEFAULT_CHOICE: GlossarySetupChoice = {
  direction: "term-to-definition",
  size: 10,
  filter: "all",
};

function chipLabel(filter: GlossaryFilter): string {
  return filter === "all" ? "All" : filter;
}

export function GlossaryScreen() {
  const { navigate, showToast, announce } = useApp();
  const [view, setView] = useState<View>("list");
  const [filter, setFilter] = useState<GlossaryFilter>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [choice, setChoice] = useState<GlossarySetupChoice>(DEFAULT_CHOICE);
  const [round, setRound] = useState<GlossaryRound | null>(null);
  const [progress, setProgress] = useState(loadProgress);

  const isWide = useMediaQuery(WIDE_QUERY);
  const counts = useMemo(() => glossaryCounts(GLOSSARY), []);
  const shown = useMemo(
    () => searchTerms(termsForFilter(GLOSSARY, filter), query),
    [filter, query],
  );
  const groups = useMemo(() => groupTerms(shown), [shown]);
  const summary = useMemo(() => glossaryProgress(GLOSSARY, progress), [progress]);
  const isFiltered = filter !== "all" || query.trim() !== "";

  function startRound() {
    const current = loadProgress();
    setProgress(current);
    setRound(startGlossaryRound(GLOSSARY, current, choice.size, choice.filter, choice.direction));
    setView("round");
  }

  function closeRound() {
    setProgress(loadProgress());
    setRound(null);
    setView("list");
  }

  function onAnswer(termId: string, knew: boolean) {
    if (!round) return;
    if (isFirstAnswer(round, termId) && !recordTermAnswer(termId, knew)) {
      showToast(SAVE_ERROR_MESSAGE);
    }
    const next = answerTerm(round, termId, knew);
    setRound(next);
    if (isFirstAnswer(round, termId)) setProgress(loadProgress());
    if (isRoundDone(next)) announce("Round finished");
  }

  function clear() {
    setFilter("all");
    setQuery("");
  }

  const currentTerm = round ? GLOSSARY.find((term) => term.id === round.queue[0]) : undefined;
  const isDone = round !== null && isRoundDone(round);

  return (
    <section className="screen glossary-screen">
      {view === "list" ? (
        <BackLink label="Practice" onClick={() => navigate(PRACTICE_ROUTE)} />
      ) : view === "setup" ? (
        <BackLink label="Glossary" onClick={() => setView("list")} />
      ) : null}
      <h1 className="page-title">
        <strong>Glossary</strong>
      </h1>
      {view === "round" && round ? (
        isDone ? (
          <GlossaryEnd round={round} terms={GLOSSARY} onAgain={startRound} onBack={closeRound} />
        ) : currentTerm ? (
          <GlossaryRun
            round={round}
            term={currentTerm}
            progress={progress}
            onAnswer={onAnswer}
            onPause={closeRound}
          />
        ) : null
      ) : null}
      {view === "setup" ? (
        <GlossarySetup terms={GLOSSARY} choice={choice} onChange={setChoice} onStart={startRound} />
      ) : null}
      {view === "list" ? (
        <>
          <header className="browse-hero">
            <div className="browse-numeral" aria-hidden="true">
              {shown.length}
            </div>
            <h2 className="browse-name">Terms</h2>
            <p className="hint">Look up a term, then practise it</p>
          </header>
          <div className="glossary-layout">
            <div className="glossary-side">
              <p className="glossary-summary">
                <span>
                  <b>{summary.seen}</b> seen · <b>{summary.safe}</b> safe
                </span>
                <span className="glossary-meter" aria-hidden="true">
                  <i
                    style={{
                      width: `${summary.total ? (summary.seen / summary.total) * 100 : 0}%`,
                    }}
                  />
                </span>
              </p>
              <button
                className="button glossary-practise"
                type="button"
                disabled={GLOSSARY.length === 0}
                onClick={() => setView("setup")}
              >
                Practise terms
              </button>
              {isWide ? <GlossaryNav groups={groups} /> : null}
            </div>
            <div className="glossary-main">
              <label className="browse-search">
                <span className="sr-only">Search terms</span>
                <input
                  type="search"
                  placeholder="Search terms"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              {isWide ? null : (
                <div className="browse-chips" role="group" aria-label="Filter terms">
                  {(["all", "D1", "D2", "D3", "D4", "D5"] as GlossaryFilter[]).map((item) => (
                    <button
                      key={item}
                      className="browse-chip"
                      type="button"
                      aria-pressed={filter === item}
                      aria-label={item === "all" ? undefined : `${item} ${DOMAIN_NAMES[item]}`}
                      onClick={() => setFilter(item)}
                    >
                      {chipLabel(item)} <b>{counts[item]}</b>
                    </button>
                  ))}
                </div>
              )}
              <p className="hint browse-live" aria-live="polite">
                {glossaryCountLabel(shown.length)}
              </p>
              {shown.length === 0 ? (
                <div className="browse-empty">
                  <p>
                    <strong>No terms match</strong>
                  </p>
                  <p className="hint">
                    {isFiltered ? "Try another word or filter." : "There are no terms yet."}
                  </p>
                  {isFiltered ? (
                    <button className="link-button" type="button" onClick={clear}>
                      Clear search and filter
                    </button>
                  ) : null}
                </div>
              ) : (
                <GlossaryList
                  groups={groups}
                  totals={counts}
                  progress={progress}
                  openId={openId}
                  isWide={isWide}
                  onOpen={setOpenId}
                />
              )}
              <p className="hint glossary-note">
                AI-written from the official docs, not independently reviewed. Check doubts at the
                source.
              </p>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
