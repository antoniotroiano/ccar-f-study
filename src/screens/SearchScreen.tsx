/* Search over the study notes and the explanations of the questions. It only reads: nothing is answered or saved. */
import { useMemo, useState } from "react";
import { AnswerExplanation } from "../components/AnswerExplanation";
import { NoteLink } from "../components/NoteLink";
import { BackLink } from "../components/parts";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { taskStatementOf } from "../focus";
import { buildQuestion } from "../quiz";
import { SEARCH_MIN_LENGTH, searchContent, type SearchResults } from "../search";

function QuestionResult({ item }: { item: SearchResults["questions"][number] }) {
  const { taskStatements } = useApp();
  const { catalog, question } = item;
  // The options stay in the order of the catalog: nothing is answered here
  const shown = buildQuestion(
    question,
    question.options.map((_, index) => index),
    0,
  );
  return (
    <details className="review-item">
      <summary>
        <span className="chip" data-domain={question.domain}>
          {question.domain}
        </span>
        <span>{question.question}</span>
      </summary>
      <div className="review-body">
        <AnswerExplanation
          catalog={catalog}
          question={shown}
          selected={[]}
          showOptionText
          showReview={false}
        />
        <NoteLink taskId={taskStatementOf(question, taskStatements)} />
      </div>
    </details>
  );
}

function Results({ results }: { results: SearchResults | null }) {
  const { navigate } = useApp();
  if (!results) {
    return (
      <p className="hint">Type at least {SEARCH_MIN_LENGTH} characters. All words must appear.</p>
    );
  }
  if (results.topics.length === 0 && results.questions.length === 0) {
    return (
      <p className="notice" role="status">
        No matches.
      </p>
    );
  }
  return (
    <>
      {results.topics.length > 0 ? (
        <>
          <h2>Study notes ({results.topics.length})</h2>
          <ul className="search-list">
            {results.topics.map((topic) => (
              <li key={topic.id}>
                <button
                  className="link-button"
                  type="button"
                  onClick={() => navigate({ name: "learn", taskId: topic.id })}
                >
                  <span className="chip" data-domain={topic.domain}>
                    {topic.id}
                  </span>{" "}
                  {topic.title} · {topic.domain}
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
  const { state, navigate } = useApp();
  const [query, setQuery] = useState("");
  const results = useMemo(
    () => searchContent(query, LEARN, state.catalogs),
    [query, state.catalogs],
  );

  return (
    <section className="screen">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">Search</h1>
      <label className="why-title" htmlFor="search-input">
        Search the study notes and the explanations of the questions
      </label>
      <input
        className="search-input"
        id="search-input"
        type="search"
        autoComplete="off"
        spellCheck={false}
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div aria-live="polite">
        <Results results={results} />
      </div>
    </section>
  );
}
