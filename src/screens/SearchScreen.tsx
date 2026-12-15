/* Search over the study notes and the explanations of the questions. It only reads: nothing is answered or saved. */
import { useEffect, useMemo, useRef } from "react";
import { AnswerExplanation } from "../components/AnswerExplanation";
import { NoteLink } from "../components/NoteLink";
import { BackLink } from "../components/parts";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { taskStatementOf } from "../focus";
import { buildQuestion } from "../quiz";
import { SEARCH_EXAMPLES, SEARCH_MIN_LENGTH, searchContent, type SearchResults } from "../search";

function QuestionResult({ item }: { item: SearchResults["questions"][number] }) {
  const { taskStatements } = useApp();
  const { catalog, question } = item;
  const taskId = taskStatementOf(question, taskStatements);
  // The options stay in the order of the catalog: nothing is answered here
  const shown = buildQuestion(
    question,
    question.options.map((_, index) => index),
    0,
  );
  return (
    <details className="review-item">
      <summary>
        <span className="review-meta">
          <span className="chip" data-domain={question.domain}>
            {question.domain}
          </span>
          {taskId ? <span className="review-task">Task {taskId}</span> : null}
          {item.isStemMatch ? null : <span>Found in the explanation</span>}
        </span>
        <span className="review-stem">{question.question}</span>
      </summary>
      <div className="review-body">
        <AnswerExplanation
          catalog={catalog}
          question={shown}
          selected={[]}
          showOptionText
          showReview={false}
        />
        <NoteLink taskId={taskId} />
      </div>
    </details>
  );
}

function resultSummary(results: SearchResults | null): string {
  if (!results) return "";
  const questions = results.questions.length + results.moreQuestions;
  return `${results.topics.length} notes, ${questions} questions`;
}

function Examples({ onPick }: { onPick: (query: string) => void }) {
  return (
    <>
      <p className="hint">Type at least {SEARCH_MIN_LENGTH} characters. All words must appear.</p>
      <div className="choice-group search-examples">
        {SEARCH_EXAMPLES.map((example) => (
          <button className="choice" key={example} type="button" onClick={() => onPick(example)}>
            {example}
          </button>
        ))}
      </div>
    </>
  );
}

function Results({ results }: { results: SearchResults }) {
  const { navigate } = useApp();
  return (
    <>
      {results.topics.length > 0 ? (
        <>
          <h2>Notes ({results.topics.length})</h2>
          <ul className="search-list">
            {results.topics.map((topic) => (
              <li key={topic.id}>
                <button
                  className="link-button"
                  type="button"
                  onClick={() => navigate({ name: "learn", taskId: topic.id })}
                >
                  <span className="chip" data-domain={topic.domain}>
                    {topic.domain}
                  </span>
                  <span>
                    {topic.id} {topic.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {results.questions.length > 0 ? (
        <>
          <h2>Questions ({results.questions.length + results.moreQuestions})</h2>
          <p className="hint">Opening a question shows the answer. Nothing is recorded.</p>
          {results.questions.map((item) => (
            <QuestionResult item={item} key={`${item.catalog.id}::${item.question.id}`} />
          ))}
          {results.moreQuestions > 0 ? (
            <p className="hint">{results.moreQuestions} more. Refine your search to see them.</p>
          ) : null}
        </>
      ) : null}
    </>
  );
}

export function SearchScreen() {
  const { state, dispatch, navigate } = useApp();
  const query = state.searchQuery;
  const inputRef = useRef<HTMLInputElement>(null);
  const setQuery = (next: string) => dispatch({ type: "setSearchQuery", query: next });
  const results = useMemo(
    () => searchContent(query, LEARN, state.catalogs),
    [query, state.catalogs],
  );
  const isEmpty = results !== null && results.topics.length === 0 && results.questions.length === 0;

  // On a touch screen the keyboard would cover the page before the learner chose to type
  useEffect(() => {
    if (window.matchMedia?.("(hover: hover)").matches) inputRef.current?.focus();
  }, []);

  return (
    <section className="screen">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">
        <strong>Search</strong>
      </h1>
      <label className="why-title" htmlFor="search-input">
        Notes and explanations
      </label>
      <input
        className="search-input"
        id="search-input"
        ref={inputRef}
        type="search"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {/* Only this short line is announced while typing, not the whole list */}
      <p className={isEmpty ? "notice" : "sr-only"} role="status">
        {isEmpty
          ? `No match for "${query.trim()}". All words must appear: try fewer or shorter words.`
          : resultSummary(results)}
      </p>
      {isEmpty ? (
        <button className="choice" type="button" onClick={() => setQuery("")}>
          Clear search
        </button>
      ) : null}
      {results ? <Results results={results} /> : <Examples onPick={setQuery} />}
    </section>
  );
}
