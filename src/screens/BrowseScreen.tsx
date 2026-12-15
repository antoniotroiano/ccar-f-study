/* Browse: every question of the main catalog with its answer and explanation, grouped by domain and task statement.
   It only shows: nothing is answered, counted or saved (apart from the star). From 1024 px the chosen question
   has its own pane next to the list. Safe areas: the page has no fixed bar, the CSS pads the end of the screen. */
import { useMemo, useState } from "react";
import { BrowseList, StatusText } from "../components/BrowseList";
import { BrowseQuestion } from "../components/BrowseQuestion";
import { BackLink } from "../components/parts";
import { DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import {
  BROWSE_FILTERS,
  browseCatalogOf,
  browseCounts,
  browseItems,
  filterBrowse,
  groupBrowse,
  type BrowseFilter,
} from "../browse";
import { useMediaQuery } from "../hooks/use-media-query";
import { practiceRoute } from "../nav";
import { loadProgress } from "../storage";

const WIDE_QUERY = "(min-width: 1024px)";

function filterLabel(filter: BrowseFilter): string {
  if (filter === "all") return "All";
  if (filter === "mistakes") return "Mistakes";
  if (filter === "starred") return "Bookmarked";
  return filter;
}

export function BrowseScreen() {
  const { state, taskStatements, navigate } = useApp();
  const catalog = browseCatalogOf(state.catalogs);
  const [filter, setFilter] = useState<BrowseFilter>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const hasPane = useMediaQuery(WIDE_QUERY);

  // A star changes the progress, so the list reads it again
  const items = useMemo(
    () => (catalog ? browseItems(catalog, loadProgress(), taskStatements) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, taskStatements, version],
  );
  const shown = useMemo(() => filterBrowse(items, filter, query), [items, filter, query]);
  const groups = useMemo(() => groupBrowse(shown), [shown]);
  const counts = useMemo(() => browseCounts(items), [items]);
  const isFiltered = filter !== "all" || query.trim() !== "";

  // On a wide screen the pane always shows a question: the chosen one, or the first of the list
  const paneItem = hasPane
    ? (shown.find((item) => item.question.id === openId) ?? shown[0] ?? null)
    : null;
  const listOpenId = hasPane ? (paneItem?.question.id ?? null) : openId;

  function clear() {
    setFilter("all");
    setQuery("");
  }

  const back = (
    <BackLink label="Practice" onClick={() => navigate(practiceRoute(state.catalogs))} />
  );
  if (!catalog) {
    return (
      <section className="screen browse-screen">
        {back}
        <h1 className="page-title">
          <strong>Browse</strong>
        </h1>
        <p className="hint">There is no catalog to browse yet.</p>
      </section>
    );
  }

  const taskTitles = taskStatements;
  return (
    <section className="screen browse-screen">
      {back}
      <h1 className="page-title">
        <strong>Browse</strong>
      </h1>
      <header className="browse-hero">
        <div className="browse-numeral" aria-hidden="true">
          {shown.length}
        </div>
        <h2 className="browse-name">Questions</h2>
        <p className="hint">{catalog.title} · answers are not counted here</p>
      </header>
      <div className="browse-layout">
        <div className="browse-main">
          <label className="browse-search">
            <span className="sr-only">Search questions</span>
            <input
              type="search"
              placeholder="Search questions"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="browse-chips" role="group" aria-label="Filter questions">
            {BROWSE_FILTERS.map((item) => (
              <button
                key={item}
                className="browse-chip"
                type="button"
                aria-pressed={filter === item}
                aria-label={
                  item.startsWith("D")
                    ? `${item} ${DOMAIN_NAMES[item as keyof typeof DOMAIN_NAMES]}`
                    : undefined
                }
                onClick={() => setFilter(item)}
              >
                {filterLabel(item)} <b>{counts[item]}</b>
              </button>
            ))}
          </div>
          <p className="hint browse-live" aria-live="polite">
            {shown.length} {shown.length === 1 ? "question" : "questions"}
          </p>
          {shown.length === 0 ? (
            <div className="browse-empty">
              <p>
                <strong>No questions match</strong>
              </p>
              <p className="hint">
                {isFiltered ? "Try another word or filter." : "This catalog has no questions."}
              </p>
              {isFiltered ? (
                <button className="link-button" type="button" onClick={clear}>
                  Clear search and filters
                </button>
              ) : null}
            </div>
          ) : (
            <BrowseList
              catalog={catalog}
              groups={groups}
              taskTitles={taskTitles}
              openId={listOpenId}
              hasPane={hasPane}
              onOpen={setOpenId}
              onStarChange={() => setVersion((value) => value + 1)}
            />
          )}
        </div>
        {paneItem ? (
          <aside className="browse-pane" aria-label="Question">
            <p className="browse-pane-meta">
              <span className="chip" data-domain={paneItem.question.domain}>
                {paneItem.question.domain}
              </span>
              {paneItem.taskId ? <span>Task {paneItem.taskId}</span> : null}
              <StatusText item={paneItem} />
            </p>
            <h2 className="browse-pane-stem">{paneItem.question.question}</h2>
            <BrowseQuestion
              key={paneItem.question.id}
              catalog={catalog}
              question={paneItem.question}
              onStarChange={() => setVersion((value) => value + 1)}
            />
          </aside>
        ) : null}
      </div>
    </section>
  );
}
