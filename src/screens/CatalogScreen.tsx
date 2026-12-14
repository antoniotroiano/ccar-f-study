/* Catalog page: round setup (length, domain or scenario, switches), mistakes, weak domains,
   status per domain and task statement, reset */
import { Fragment, useEffect, useMemo } from "react";
import { ExamSetup } from "../components/ExamSetup";
import { BackLink, Choice, DomainStatus, SwitchRow, WeakBadge, Bar } from "../components/parts";
import { CONFIG, DOMAIN_NAMES, TASK_MIN_ANSWERS } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { SCENARIO_PREFIX, TASK_PREFIX } from "../focus";
import { availableQuestionCount } from "../learning";
import { useStartRound } from "../hooks/use-start-round";
import { mistakeCountFor, pausedRoundOf } from "../round-flow";
import { noteDomainOf } from "../search";
import { computeStats } from "../stats";
import { repeatWrongEnabled, resetCatalogProgress, loadBackupInfo } from "../storage";
import type { Catalog, RoundMode } from "../types";

// Scenarios that at least one question of the catalog belongs to
function scenariosInCatalog(catalog: Catalog) {
  return (catalog.scenarios ?? []).filter((scenario) =>
    catalog.questions.some((question) => question.scenario === scenario.id),
  );
}

export function CatalogScreen({ catalogId }: { catalogId: string }) {
  const { state, taskStatements, navigate, updateSettings } = useApp();
  const startRound = useStartRound();
  const { settings } = state;
  const catalog = state.catalogs.find((item) => item.id === catalogId);

  useEffect(() => {
    if (!catalog) navigate({ name: "home" });
  }, [catalog, navigate]);

  const stats = useMemo(
    () => (catalog ? computeStats(catalog, { allCatalogs: state.catalogs, taskStatements }) : null),
    [catalog, state.catalogs, taskStatements],
  );
  if (!catalog || !stats) return null;

  const scenarios = scenariosInCatalog(catalog);
  const domainsInCatalog = stats.domains.map((item) => item.domain);
  const isKnownFocus =
    settings.domain === "all" ||
    domainsInCatalog.some((domain) => domain === settings.domain) ||
    scenarios.some((scenario) => SCENARIO_PREFIX + scenario.id === settings.domain);
  const focus = isKnownFocus ? settings.domain : "all";

  const isFixedRound = catalog.fixedRound === true;
  const roundFilter = isFixedRound ? "all" : focus;
  const roundLength = isFixedRound ? catalog.questions.length : settings.length;
  const availableCount = availableQuestionCount(catalog, roundFilter, taskStatements);
  const roundSize = Math.min(roundLength, availableCount);
  const isShort = availableCount < settings.length;
  const mistakeCount = mistakeCountFor(catalog, roundFilter, taskStatements);
  const hasPausedRound = pausedRoundOf(catalog) !== null;
  const isRepeatOn = repeatWrongEnabled(settings, catalog);
  const chosenScenario = scenarios.find((scenario) => SCENARIO_PREFIX + scenario.id === focus);

  function start(filter: string, length: number, mode: RoundMode) {
    if (catalog) startRound(catalog, filter, length, mode);
  }

  function resetProgress() {
    if (!catalog) return;
    const tip = loadBackupInfo().lastExportAt
      ? ""
      : "\n\nTip: you have not exported a backup yet. Cancel and export one first.";
    const question = `Reset all progress, statistics, exam results and paused work for "${catalog.title}"? This cannot be undone.${tip}`;
    if (!window.confirm(question)) return;
    resetCatalogProgress(catalog, state.catalogs);
    navigate({ name: "home" }, "Progress reset.");
  }

  const switches = (
    <>
      <h2>Options</h2>
      <SwitchRow
        id="repeat-label"
        label="Repeat wrong questions"
        isOn={isRepeatOn}
        onToggle={() =>
          updateSettings({ repeat: { ...settings.repeat, [catalog.id]: !isRepeatOn } })
        }
      >
        A wrong question comes back at the end of the round, up to {CONFIG.MAX_REPEATS} times. If it
        is still wrong after that, it goes to box 1 and returns in a later round. Repeats do not
        count towards your score.
      </SwitchRow>
      <SwitchRow
        id="check-first-label"
        label="Check before answering"
        isOn={settings.checkFirst}
        onToggle={() => updateSettings({ checkFirst: !settings.checkFirst })}
      >
        Tapping an answer only selects it. The answer counts when you press &quot;Check
        answer&quot;. Useful on a phone.
      </SwitchRow>
    </>
  );

  const mistakes = (
    <>
      <div className="button-row">
        <button
          className="button secondary"
          type="button"
          disabled={mistakeCount === 0}
          onClick={() => start(roundFilter, roundLength, "mistakes")}
        >
          Practice my mistakes ({mistakeCount})
        </button>
      </div>
      <p className="hint">
        {mistakeCount === 0 ? "No mistakes yet. " : ""}Mistakes are the questions in box 1: answered
        wrong or guessed, or right but rated Unsure on the first try. They leave it when you answer
        them right and rate them Sure.
      </p>
    </>
  );

  const resetZone = (
    <div className="button-row danger-zone">
      <button className="button ghost danger" type="button" onClick={resetProgress}>
        Reset progress
      </button>
    </div>
  );

  if (isFixedRound) {
    return (
      <section className="screen">
        <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
        <h1 className="page-title">{catalog.title}</h1>
        <div className="two-col">
          <div>
            <p className="round-summary">
              This catalog has {catalog.questions.length} questions. Every round uses all of them.
            </p>
            {hasPausedRound ? (
              <p className="hint">Starting a new round replaces your paused round.</p>
            ) : null}
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => start("all", catalog.questions.length, "mixed")}
              >
                Start round
              </button>
            </div>
            <h2>Focused practice</h2>
            {mistakes}
            {switches}
          </div>
          <div>
            <DomainStatus domains={stats.domains} />
          </div>
        </div>
        {resetZone}
      </section>
    );
  }

  const weakCount = stats.weakDomains.length;
  return (
    <section className="screen">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">{catalog.title}</h1>
      <div className="two-col">
        <div>
          <h2>Round</h2>
          <h3>Questions per round</h3>
          <div className="choice-group" role="group" aria-label="Questions per round">
            {CONFIG.ROUND_LENGTHS.map((length) => (
              <Choice
                key={length}
                label={String(length)}
                isSelected={settings.length === length}
                onSelect={() => updateSettings({ length })}
              />
            ))}
          </div>
          {domainsInCatalog.length > 1 ? (
            <>
              <h2>Domain</h2>
              <div className="choice-group" role="group" aria-label="Domain filter">
                <Choice
                  label="All"
                  isSelected={focus === "all"}
                  onSelect={() => updateSettings({ domain: "all" })}
                />
                {domainsInCatalog.map((domain) => (
                  <Choice
                    key={domain}
                    label={domain}
                    fullName={`${domain} · ${DOMAIN_NAMES[domain]}`}
                    isSelected={focus === domain}
                    onSelect={() => updateSettings({ domain })}
                  />
                ))}
              </div>
              {focus in DOMAIN_NAMES ? (
                <p className="hint">
                  <strong>{DOMAIN_NAMES[focus as keyof typeof DOMAIN_NAMES]}</strong>
                </p>
              ) : null}
            </>
          ) : null}
          {scenarios.length > 1 ? (
            <>
              <h2>Scenario</h2>
              <div className="choice-group" role="group" aria-label="Scenario filter">
                {scenarios.map((scenario, index) => (
                  <Choice
                    key={scenario.id}
                    label={`S${index + 1}`}
                    fullName={`S${index + 1} · ${scenario.title}`}
                    isSelected={focus === SCENARIO_PREFIX + scenario.id}
                    onSelect={() => updateSettings({ domain: SCENARIO_PREFIX + scenario.id })}
                  />
                ))}
              </div>
              {chosenScenario ? (
                <p className="hint">
                  <strong>{chosenScenario.title}</strong>
                </p>
              ) : null}
              <p className="hint choice-note">
                A round uses one focus: all questions, one domain or one scenario. Choosing one
                clears the other.
              </p>
            </>
          ) : null}
          <p className={`round-summary${isShort ? " short" : ""}`}>
            {isShort
              ? `Only ${availableCount} question${availableCount === 1 ? "" : "s"} available here, so this round has ${roundSize}.`
              : `This round has ${roundSize} questions.`}
          </p>
          {hasPausedRound ? (
            <p className="hint">Starting a new round replaces your paused round.</p>
          ) : null}
          <div className="button-row">
            <button
              className="button"
              type="button"
              disabled={roundSize === 0}
              onClick={() => start(roundFilter, roundLength, "mixed")}
            >
              Start round
            </button>
          </div>
          <h2>Focused practice</h2>
          {mistakes}
          {domainsInCatalog.length > 1 ? (
            <>
              <div className="button-row">
                <button
                  className="button secondary"
                  type="button"
                  disabled={weakCount === 0}
                  onClick={() => start("all", settings.length, "weak")}
                >
                  Practice weak domains
                  {weakCount > 0
                    ? ` (${stats.weakDomains.map((item) => item.domain).join(", ")})`
                    : ""}
                </button>
              </div>
              <p className="hint">
                {weakCount === 0 ? "No weak areas yet. " : ""}A round with questions only from the
                domains where your last answers are below {CONFIG.WEAK_THRESHOLD} % (at least{" "}
                {CONFIG.MIN_ANSWERS} answers in the domain).
              </p>
            </>
          ) : null}
          {switches}
        </div>
        <div>
          {catalog.noExam ? null : <ExamSetup catalog={catalog} />}
          <DomainStatus domains={stats.domains} />
          {stats.statements.length > 0 ? (
            <details className="task-details">
              <summary>By task statement ({stats.statements.length})</summary>
              <p className="hint">
                The task statements of the Exam Guide. Rate of all your answers to questions of this
                task statement, shown from {TASK_MIN_ANSWERS} answers. Every task statement has only
                a few questions, so treat single values with care. Safe: questions in box{" "}
                {CONFIG.SAFE_BOX} or higher, which takes about three right answers in a row rated
                Sure.
              </p>
              <ul className="task-list">
                {stats.statements.map((item) => (
                  <li className="task-row" key={item.id}>
                    <span className="domain-name">{item.id}</span>
                    <span className="task-title">
                      {item.title}
                      {item.isWeak ? (
                        <Fragment>
                          {" "}
                          <WeakBadge />
                        </Fragment>
                      ) : null}
                    </span>
                    <span className="domain-score">
                      {item.hasData && item.allTime.rate !== null
                        ? `${item.allTime.rate} % · `
                        : ""}
                      {item.allTime.total} {item.allTime.total === 1 ? "answer" : "answers"}
                    </span>
                    {item.hasData && item.allTime.rate !== null ? (
                      <Bar percent={item.allTime.rate} />
                    ) : (
                      <div className="bar" />
                    )}
                    <span className="task-safe">
                      {item.safe} of {item.questions} safe
                    </span>
                    {noteDomainOf(item.id, LEARN) ? (
                      <button
                        className="button ghost task-note"
                        type="button"
                        aria-label={`Read the study note for task statement ${item.id}`}
                        onClick={() => navigate({ name: "learn", taskId: item.id })}
                      >
                        Note
                      </button>
                    ) : null}
                    <button
                      className="button ghost task-practice"
                      type="button"
                      aria-label={`Practice task statement ${item.id}`}
                      onClick={() => start(TASK_PREFIX + item.id, settings.length, "mixed")}
                    >
                      Practice
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      </div>
      {resetZone}
    </section>
  );
}
