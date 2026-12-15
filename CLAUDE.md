# CCAR-F Study: notes for Claude

Personal learning app for the Claude Certified Architect – Foundations exam (exam code CCAR-F). TypeScript (strict),
React and Vite, hosted on GitHub Pages. Read `README.md` first, then `docs/feature-ideas.md` (local only) for open
ideas.

## Rules that matter

- **Only the user commits and pushes.** Never commit, push or change git settings, and do not ask or offer to do it (no
  "shall I commit?" in questions or wrap-ups). The user will say when they want help, for example with a commit message.
- **Never commit, push or change git settings unless asked.** The repo has a local git author (private identity). The
  global git identity on this machine is a work identity: never commit with it.
- **`docs/` is local only and ignored by git.** Never copy its content into published files. Folders: `official/` (Exam
  Guide, cached docs), `personal/` (score report), `planung/` (project plan and build briefs), `reviews/` (review
  reports and prompts), `releases/` (technical changelogs), `katalog/` (question style guide), `0.3.0/` (plan of the
  TypeScript migration), plus `feature-ideas.md` and `exam-objectives.json`. All other `.md` files in the project root
  are published: README, CHANGELOG, CLAUDE.
- Never put secrets, tokens or personal data in any file.
- The Exam Guide samples (`src/data/exam-guide-samples.ts`) and the scenario texts come from the Exam Guide. Rights are
  not cleared for a public repo. Do not add more Exam Guide text without asking.
- UI text is English only. No German UI.
- Match the surrounding code: plain functions, `const`/`let`, short comments that say why. A new dependency needs a
  reason and the user's OK.
- Mobile safe areas: `viewport-fit=cover` is set in `index.html`, the rules with `env(safe-area-inset-*)` live in
  `src/styles.css` (top, bottom, left and right). A new fixed bar, toast or modal at an edge must use them.
- Hover colours only inside `@media (hover: hover)`, so a tapped element does not stay coloured on touch screens.

## Commands

```
npm run dev            # dev server, open the address it prints (ends in /ccar-f-study/)
npm run build          # type check, then production build into dist/
npm run preview        # serve dist/ locally, needed to test the service worker and offline mode
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit
npm run format         # Prettier (format:check only checks)
npm test               # Vitest, all unit and screen tests
npm run check-catalog  # source quotes of the core catalog against docs/official/ (skipped without docs/)
```

`index.html` no longer works by double-click: the app needs a server (`npm run dev` or `npm run preview`). A task is
done when `lint`, `typecheck` and `test` are green. The same three run in the deploy workflow.

## Structure

- `src/` logic as plain modules, each with a `*.test.ts` next to it:
  - `config.ts` (all numbers), `types.ts` (shapes of everything that is stored), `storage.ts` (all localStorage access),
    `quiz.ts`, `learning.ts`, `exam.ts`, `stats.ts`, `focus.ts` (round focus), `home-focus.ts` (next step on Home and on Practice), `backup.ts`, `catalog-import.ts`,
    `search.ts`, `browse.ts` (list, filter and groups of the Browse page, nothing stored), `flashcards.ts` (session deck of the flashcards, nothing stored), `badges.ts` and `badges-flow.ts` (badges worked out from the stored data, nothing stored; the flow file reads the data), `glossary.ts` and `glossary-flow.ts` (terms: search, groups, choice of a round, boxes under the pseudo catalog `glossary` in the progress, masking of the term; the flow file writes the first answer), `topic-question.ts` (question of a task statement for "Try a question", nothing stored), `notes-status.ts` (new, started or covered per task statement of the study notes, derived from progress, nothing stored), `result-actions.ts` (what the result page offers and says: domains weakest first, review status and filter chips, mistakes count, box, confidence, weak-area and pace lines, pass-line sentences; nothing stored), `stats-view.ts` (what the Stats page says: readiness criteria, weakest domain, domain state and order, exam and round summaries, trend scale; nothing stored), `lib/` (dates, validation, format, clipboard, download, service worker helpers).
  - Flows between logic and screens: `round-flow.ts`, `exam-flow.ts`, `more-flow.ts`, `reported.ts`.
  - UI: `App.tsx`, `router.ts` (hash routes), `app-state.ts` (reducer), `context.tsx` (`AppProvider`, `useApp()`),
    `learn-nav.ts` (previous and next study topic), `hooks/` (among them `use-time-announcements.ts`: tells a screen reader when 10 and 1 minute of an exam are left), `nav.ts` (places of the navigation and the six ways to practise), `practice-tags.ts` (small marks of the Practice entries), `components/` (`TabBar.tsx`: bottom bar on phones, `PracticeMenu.tsx`: the Practice disclosure menu of the top bar (keys, focus, closing), `PracticeScreen.tsx` (screens): the overview with tiles, `MoreSheet.tsx`: its More sheet, `NavLink.tsx`: guarded link, `HomeDomains.tsx`: domain list of Home, `PracticeHead.tsx`, `FocusPicker.tsx`, `ExamSetup.tsx`, `TaskList.tsx`, `RunningExam.tsx`: the parts of the Practice page; `StatsDeck.tsx`, `StatsPanel.tsx`, `StatsDomains.tsx`, `StatsHistory.tsx`, `StatsMeter.tsx`, `StatsGlossary.tsx`, `StatsBadges.tsx`, `StatsHeatmap.tsx` and `HeatmapCells.tsx` (map of the task statements, small copy on Home), `StatsKinds.tsx` (Select 1 against Select 2), `HomeStand.tsx` ("Where you stand", wide Home), `TrendLine.tsx`, `ReportedQuestions.tsx`: the parts of the Stats page; `QuestionStem.tsx` and `ScenarioBox.tsx`: the question card of a round and an exam (tags and scenario in one line, text cut on phones with "Read all"); `NotesHead.tsx`: head of the Notes page (`CatalogScreen.tsx`: Round or Mock exam switch, suggested step, one focus choice), `ResultHero.tsx`, `ResultDomains.tsx`, `ReviewList.tsx` and `ReviewItem.tsx`: the result page (head like the Notes head, domains, filterable review), `ConfirmDialog.tsx`: the question dialog behind `useApp().confirm`, never `window.confirm`), `screens/` (`SettingsScreen.tsx`: the Settings page with its sections in `components/`), `styles.css` (plain CSS, classes).
  - Data: `data/core/` (179 questions, written with another Claude session), `data/core-domains.ts` (one catalog per
    domain, same question objects, shares progress via `progressId`), `data/question-reviews.ts` (date of the second AI review per question id, shown under the explanation, never a person's check), `data/exam-guide-samples.ts`, `data/flashcards.ts` (fact cards from the docs cache, never from the Exam Guide), `data/glossary.ts` (terms from the docs cache, never from the Exam Guide; ids `gl-d1-001` never change),
    `data/task-statements.ts`, `data/learn/` and `data/learn.ts` (study notes), `data/learn-extra/` and `data/learn-extra.ts` (deep dive and Build it for all 30 task statements), `data/catalogs.ts` (list of built-in
    catalogs), `data/legacy-ids.json` (ids of version 0.2.0, see below).
  - Test helpers (not part of the app): `test-helpers.ts`, `test-render.tsx`, `test-setup.ts`, `test-stubs/`.
- `build/pwa.ts`: manifest and Workbox settings for `vite-plugin-pwa`. `vite.config.ts`, `vitest.config.ts`.
- `public/icons/`: app icons. `tools/`: `bump-version.mjs`, `release-notes.mjs`, `check-catalog.test.ts`.
- `.github/workflows/deploy.yml` (checks, then deploy and release for a new version) and `.github/dependabot.yml`
  (`npm` and `github-actions`, weekly).

## How the app works (short)

- Boxes 1 to 5 (Leitner). Wrong or "Guessed" answers go to box 1. Guessed counts as not correct in all statistics.
- A round focus is one string: `all`, a domain (`D1`), a scenario (`scenario:s3`) or a task statement (`task:1.3`).
  Modes: `mixed`, `mistakes`, `weak`, `diagnostic`.
- Exam: 60 questions, 120 minutes (or no limit, or review mode), end-time based timer, answers are recorded only on
  submit. The scenario exam picks 4 of 6 scenarios.
- The bottom tab bar (`TabBar.tsx`) shows only under 640 px and is hidden on `run` and `end` (`showsTabBar` in `router.ts`).
- Routes are hash routes: `#home`, `#settings` (in More and the top bar, no tab; backup, import, exam date, learning defaults, danger zone, About), `#practice` (overview of the ways to practise, behind the Practice tab and the word Practice in the top bar), `#catalog/<id>` (the Questions page; `#catalog/<id>/exam` opens its mock exam view), `#run`, `#end`, `#search`, `#help`, `#stats`, `#diagnostic`,
  `#learn[/<taskId>]`, `#browse` (all questions with answers, `browse.ts`, nothing stored), `#cards` (flashcards, deck only in the screen state), `#badges` (milestones, behind a block on the Stats page; computed on opening, nothing stored), `#glossary` (terms; the round lives in the screen, the box of a term is saved in the progress as `glossary::<id>`; the id `glossary` is reserved for catalogs). A study note can have a deep dive and a Build it (`data/learn-extra`), and every note with questions shows "Try a question" (`components/TopicQuestion.tsx`): answers there are never stored. Back from a round or exam asks and pauses it. There is no way forward into a round.
- **One run screen for all round modes.** `QuestionScreen.tsx` and `OverviewScreen.tsx` draw every round (mixed, mistakes, weak, diagnostic); the mode only changes which questions are picked and what the result page says. Never branch on `round.mode` in the run screen or its components. The progress marks are one thin, centred segment per question for every round length (no dots). `screens/RunModes.test.tsx` compares the modes. The mock exam has its own screen (`ExamScreen.tsx`), so a change to the look of a question must be made in the shared parts (`QuestionStem`, `ScenarioBox`, `OptionButton`, `AnswerExplanation`) to reach both.
- `quiz.ts` changes the round object directly. Screens call `roundChanged` afterwards, and changes go through
  functions in `round-flow.ts` (the ESLint rule `react-hooks/immutability` forbids them in components).
- Time is a parameter (`now`, default `Date.now()`) in the flow functions, because `react-hooks/purity` forbids
  `Date.now()` in render.

## Saved data: never break it

- Progress is stored per `dataId(catalog)::questionId`. **Never change question ids, catalog ids or `progressId` of
  published questions:** progress would be lost. `src/data/legacy-ids.json` and the data tests guard this.
- localStorage keys all start with `ccarf.` (runs, progress, history, rounds, settings, exams, examresults, imported,
  theme, backup, flags, practice, diagnostic, device). New settings fields go into the existing `ccarf.settings.v1` object (`loadSettings` fills defaults, no new key). The theme choice "Device" deletes `ccarf.theme.v1`. "Delete all data" removes every `ccarf.` key except `device`. A change in their format needs a new key version and a migration
  or a note in the changelog. Backups carry `version: 1`.
- `src/compat/` holds a fixture written by the real 0.2.0 code and a test that the current app reads it (progress,
  paused round and exam, backup). Keep it green. Do not replace it with real personal data.

## Testing

- Vitest with jsdom and React Testing Library. Every new or changed logic gets unit tests (positive, negative and edge
  cases). A new user flow may get a screen test through `renderApp` in `test-render.tsx`. There is no E2E framework.
- Never weaken or delete a test to make it pass. Look at the UI with `npm run dev` and the browser preview after UI
  changes. After editing, the browser may show old files: reload twice, or clear the service worker and caches.

## Release

Version lives only in `package.json` (shown in the app through `src/version.ts`, and used as the service worker cache
name `ccarf-<version>`). Raise it with `node tools/bump-version.mjs minor|patch` (also updates `package-lock.json`).
Version `0.x` means early phase. Add a `CHANGELOG.md` entry (`## <version> (<date>)`) in the same change. Do not raise
the version on your own while a release is still unpublished: collect changes in the open changelog entry.

**The release is automatic.** `.github/workflows/deploy.yml` checks every push and pull request (lint, typecheck, test,
build). A push to `main` whose `package.json` version has no tag `v<version>` yet is also published to GitHub Pages and
gets a GitHub release with that tag and the changelog entry as text (`node tools/release-notes.mjs` prints the same).
A push to `main` without a new version changes nothing on the live site. A new version without a changelog entry fails
the run before anything is published. The user does the merge; Pages must have the source "GitHub Actions".

Hosting is GitHub Pages. `base` is `/ccar-f-study/` (`build/pwa.ts`, `APP_BASE`). The README has no development section
beyond how to start the app, on purpose: only the author works on this. A built-in catalog is a module in `src/data/`
added to `BUILT_IN_CATALOGS`.

## Before a resit or a new Exam Guide version

Check the version of the Exam Guide and its sources, refresh the docs cache in `docs/official/docs-cache/`, then run
`npm run check-catalog` (source quotes and the flashcard sources). Re-check the study notes and deep dives
(`data/learn*`, check date in each domain) and the "Current state" hints against the new docs.
