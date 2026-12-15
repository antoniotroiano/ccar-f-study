/* Catalog page: round setup (length, domain or scenario, switches), mistakes, weak domains,
   status per domain and task statement, reset */
import { useEffect, useMemo, useState } from "react";
import { ExamSetup } from "../components/ExamSetup";
import { PausedWork } from "../components/PausedWork";
import { TaskList } from "../components/TaskList";
import { FocusPicker } from "../components/FocusPicker";
import type { FocusOption } from "../components/FocusPicker";
import { Choice, DomainStatus, SwitchRow } from "../components/parts";
import { PracticeTitle, PracticeViewSwitch, SuggestedStep } from "../components/PracticeHead";
import type { PracticeView } from "../components/PracticeHead";
import { browseCatalogOf } from "../browse";
import { CONFIG, DOMAIN_NAMES } from "../config";
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { pausedExamOf } from "../exam-flow";
import { SCENARIO_PREFIX, TASK_PREFIX } from "../focus";
import { nextStep, shouldStartWithDiagnostic } from "../home-focus";
import { describeRound } from "../lib/format";
import { availableQuestionCount } from "../learning";
import { useExamActions } from "../hooks/use-exam-actions";
import { useResumeRound } from "../hooks/use-resume-round";
import { useStartRound } from "../hooks/use-start-round";
import { mistakeCountFor, pausedRoundOf, starredCountFor } from "../round-flow";
import { noteDomainOf } from "../search";
import { canDiagnose, computeStats } from "../stats";
import { clearRun, loadDiagnostics, repeatWrongEnabled } from "../storage";
import type { Catalog, RoundMode } from "../types";

// Scenarios that at least one question of the catalog belongs to
const ALL_FOCUS: FocusOption = { value: "all", code: "All", name: "All domains" };

function scenariosInCatalog(catalog: Catalog) {
  return (catalog.scenarios ?? []).filter((scenario) =>
    catalog.questions.some((question) => question.scenario === scenario.id),
  );
}

export function CatalogScreen({ catalogId }: { catalogId: string }) {
  const { state, taskStatements, navigate, updateSettings, confirm } = useApp();
  const startRound = useStartRound();
  const resumeRound = useResumeRound();
  const examActions = useExamActions();
  const [view, setView] = useState<PracticeView>("round");
  const [showsOptions, setShowsOptions] = useState(false);
  const [, setVersion] = useState(0); // raised after a paused round is discarded
  const [now] = useState(() => Date.now()); // the page is drawn again on every visit
  const [diagnostics] = useState(loadDiagnostics);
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
  const starredCount = starredCountFor(catalog, roundFilter, taskStatements);
  const pausedRound = pausedRoundOf(catalog);
  const hasPausedRound = pausedRound !== null;
  const runningExam = catalog.noExam ? null : pausedExamOf(catalog);
  const hasExamView = !catalog.noExam && !catalog.fixedRound;
  const activeView = hasExamView ? view : "round";
  const startsWithDiagnostic = shouldStartWithDiagnostic(
    catalog,
    stats,
    hasPausedRound || runningExam !== null,
  );
  const suggestion = nextStep(stats, startsWithDiagnostic, diagnostics[catalog.id] !== undefined);
  const showsSuggestion =
    !catalog.fixedRound &&
    !hasPausedRound &&
    runningExam === null &&
    suggestion.kind !== "practice";
  // One filled button per panel: a paused round or exam or a suggestion comes first, Start round is the second action
  const startClass =
    hasPausedRound || runningExam !== null || showsSuggestion ? "button secondary" : "button";
  const isRepeatOn = repeatWrongEnabled(settings, catalog);
  const domainOptions: FocusOption[] = domainsInCatalog.map((domain) => ({
    value: domain,
    code: domain,
    name: DOMAIN_NAMES[domain],
    domain,
  }));
  const scenarioOptions: FocusOption[] = scenarios.map((scenario, index) => ({
    value: SCENARIO_PREFIX + scenario.id,
    code: `S${index + 1}`,
    name: scenario.title,
  }));
  // The code of the chosen domain or scenario, for the label of the button that follows the focus
  const focusCode =
    [...domainOptions, ...scenarioOptions].find((option) => option.value === roundFilter)?.code ??
    null;

  function start(filter: string, length: number, mode: RoundMode) {
    if (catalog) startRound(catalog, filter, length, mode);
  }

  // Inside the round panel the headings sit one level below "Round"; the fixed round has no such panel
  const SectionHeading = isFixedRound ? "h2" : "h3";

  async function discardRound() {
    const question = "Discard the paused round? Answers already given stay in your statistics.";
    if (!catalog || !(await confirm(question, { confirmLabel: "Discard" }))) return;
    clearRun(catalog.id);
    setVersion((value) => value + 1);
  }

  async function discardExam() {
    if (catalog && (await examActions.discard(catalog))) setVersion((value) => value + 1);
  }

  function runSuggestion() {
    if (suggestion.kind === "diagnostic") navigate({ name: "diagnostic" });
    else if (suggestion.kind === "domain") start(suggestion.domain, settings.length, "mixed");
  }

  const switches = (
    <>
      <button
        className="text-toggle options-toggle"
        type="button"
        aria-expanded={showsOptions}
        onClick={() => setShowsOptions(!showsOptions)}
      >
        Options
      </button>
      {showsOptions ? (
        <>
          <SwitchRow
            id="repeat-label"
            label="Repeat wrong questions"
            isOn={isRepeatOn}
            onToggle={() =>
              updateSettings({ repeat: { ...settings.repeat, [catalog.id]: !isRepeatOn } })
            }
          >
            A wrong question comes back at the end of the round, up to {CONFIG.MAX_REPEATS} times.
          </SwitchRow>
          <SwitchRow
            id="check-first-label"
            label="Check before answering"
            isOn={settings.checkFirst}
            onToggle={() => updateSettings({ checkFirst: !settings.checkFirst })}
          >
            Tapping an answer only selects it. It counts when you press &quot;Check answer&quot;.
          </SwitchRow>
        </>
      ) : null}
    </>
  );

  // Without a mistake there is nothing to start, so the button only appears when it can be used
  const mistakes =
    mistakeCount === 0 ? (
      <p className="hint">No mistakes yet.</p>
    ) : (
      <>
        <div className="button-row">
          <button
            className="button secondary"
            type="button"
            onClick={() => start(roundFilter, roundLength, "mistakes")}
          >
            Practice my mistakes{focusCode ? ` in ${focusCode}` : ""} ({mistakeCount})
          </button>
        </div>
        <p className="hint">Questions you got wrong, guessed or rated Unsure.</p>
      </>
    );

  // Same as the mistakes: the button only appears when there is something to practise
  const starred =
    starredCount === 0 ? (
      <p className="hint">No starred questions yet. Tap the star on a question to add one.</p>
    ) : (
      <>
        <div className="button-row">
          <button
            className="button secondary"
            type="button"
            onClick={() => start(roundFilter, roundLength, "starred")}
          >
            Practice starred{focusCode ? ` in ${focusCode}` : ""} ({starredCount})
          </button>
        </div>
        <p className="hint">Questions you marked with the star.</p>
      </>
    );

  const helpLink = (
    <p className="hint">
      <button className="link-button" type="button" onClick={() => navigate({ name: "help" })}>
        How rounds work
      </button>
      {browseCatalogOf(state.catalogs)?.id === catalog.id ? (
        <>
          {" · "}
          <button
            className="link-button"
            type="button"
            onClick={() => navigate({ name: "browse" })}
          >
            Browse all questions
          </button>
        </>
      ) : null}
    </p>
  );

  if (isFixedRound) {
    return (
      <section className="screen">
        <PracticeTitle catalogTitle={catalog.title} />
        <div className="two-col">
          <div>
            {pausedRound ? (
              <div className="practice-suggestion">
                <PausedWork
                  round={pausedRound}
                  exam={null}
                  now={now}
                  onResumeRound={() => resumeRound(catalog)}
                  onDiscardRound={discardRound}
                  onResumeExam={() => examActions.resume(catalog)}
                  onDiscardExam={discardExam}
                />
              </div>
            ) : null}
            <p className="round-summary">
              This catalog has {catalog.questions.length} questions. Every round uses all of them.
            </p>
            <div className="button-row practice-start">
              <button
                className={startClass}
                type="button"
                onClick={() => start("all", catalog.questions.length, "mixed")}
              >
                Start round
              </button>
            </div>
            <SectionHeading>Focused practice</SectionHeading>
            {mistakes}
            {starred}
            {switches}
            {helpLink}
          </div>
          <div>
            <DomainStatus domains={stats.domains} />
          </div>
        </div>
      </section>
    );
  }

  const weakCount = stats.weakDomains.length;
  const showsDiagnosticSuggestion = showsSuggestion && suggestion.kind === "diagnostic";
  // The suggestion already starts the one weak domain, so a second button for it would repeat the action
  const suggestionCoversWeak = showsSuggestion && suggestion.kind === "domain" && weakCount === 1;
  const showsWeak = domainsInCatalog.length > 1 && weakCount > 0 && !suggestionCoversWeak;
  const showsDiagnostic = canDiagnose(catalog, stats) && !showsDiagnosticSuggestion;
  const showsFocusedPractice = showsWeak || showsDiagnostic;
  const roundSummary = describeRound(availableCount, roundSize, isShort, focusCode);
  return (
    <section className="screen">
      <PracticeTitle catalogTitle={catalog.title} />
      {hasExamView ? <PracticeViewSwitch view={activeView} onChange={setView} /> : null}
      <div className="two-col">
        <div className="panel-column">
          {activeView === "exam" ? (
            <div className="panel">
              <ExamSetup catalog={catalog} />
            </div>
          ) : (
            <>
              <div className="panel">
                <h2 className="sr-only">Round</h2>
                {pausedRound || runningExam ? (
                  <div className="practice-suggestion">
                    <PausedWork
                      round={pausedRound}
                      exam={runningExam}
                      now={now}
                      onResumeRound={() => resumeRound(catalog)}
                      onDiscardRound={discardRound}
                      onResumeExam={() => examActions.resume(catalog)}
                      onDiscardExam={discardExam}
                    />
                  </div>
                ) : null}
                {showsSuggestion ? <SuggestedStep step={suggestion} onRun={runSuggestion} /> : null}
                {hasPausedRound || runningExam ? <h3>New round</h3> : null}
                <h3>Questions per round</h3>
                <div className="choice-group even" role="group" aria-label="Questions per round">
                  {CONFIG.ROUND_LENGTHS.map((length) => (
                    <Choice
                      key={length}
                      label={String(length)}
                      isSelected={settings.length === length}
                      onSelect={() => updateSettings({ length })}
                    />
                  ))}
                </div>
                {domainsInCatalog.length > 1 || scenarios.length > 1 ? (
                  <>
                    <h3>Focus</h3>
                    <FocusPicker
                      all={ALL_FOCUS}
                      domains={domainsInCatalog.length > 1 ? domainOptions : []}
                      scenarios={scenarios.length > 1 ? scenarioOptions : []}
                      focus={focus}
                      onSelect={(value) => updateSettings({ domain: value })}
                    />
                  </>
                ) : null}
                <p className={`round-summary${isShort ? " short" : ""}`}>{roundSummary}</p>
                <div className="button-row practice-start">
                  <button
                    className={startClass}
                    type="button"
                    disabled={roundSize === 0}
                    onClick={() => start(roundFilter, roundLength, "mixed")}
                  >
                    Start round
                  </button>
                </div>
                {mistakes}
                {starred}
                {switches}
                {helpLink}
              </div>
              {showsFocusedPractice ? (
                <div className="panel">
                  <h2>Focused practice</h2>
                  <p className="hint">Ignores the focus above.</p>
                  {showsWeak ? (
                    <>
                      <div className="button-row">
                        <button
                          className="button secondary"
                          type="button"
                          onClick={() => start("all", settings.length, "weak")}
                        >
                          Practice domains below target (
                          {stats.weakDomains.map((item) => item.domain).join(", ")})
                        </button>
                      </div>
                      <p className="hint">
                        Every domain below {CONFIG.WEAK_THRESHOLD} % over your last answers.
                      </p>
                    </>
                  ) : null}
                  {showsDiagnostic ? (
                    <>
                      <div className="button-row">
                        <button
                          className="button secondary"
                          type="button"
                          onClick={() => navigate({ name: "diagnostic" })}
                        >
                          Diagnostic
                        </button>
                      </div>
                      <p className="hint">
                        {CONFIG.DIAGNOSTIC_QUESTIONS} questions across the domains.
                      </p>
                    </>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>
        <div className="panel-column">
          {stats.domains.length > 0 ? (
            <div className="panel">
              <DomainStatus domains={stats.domains} />
            </div>
          ) : null}
          <TaskList
            statements={stats.statements}
            hasNote={(taskId) => noteDomainOf(taskId, LEARN) !== null}
            onPractice={(taskId) => start(TASK_PREFIX + taskId, settings.length, "mixed")}
            onNote={(taskId) => navigate({ name: "learn", taskId })}
          />
        </div>
      </div>
    </section>
  );
}
