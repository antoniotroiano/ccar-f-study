# Changelog

Every release gets a version number and a GitHub release. Raise the number with
`node tools/bump-version.mjs patch|minor|major`, then add an entry here.
While the version starts with `0.`, the app is in its early phase: `minor` for new features, `patch` for fixes and new
questions. `1.0.0` is for the first version you consider stable, ideally after other people have tried it. After that:
`major` for changes that break saved data, `minor` for new features, `patch` for fixes and new questions.

## 0.8.0 (2026-12-17)

**New**

- **Cards: 32 → 92.** Every task statement now has at least 3 fact cards (D1 21, D2 15, D3 18, D4 19, D5 19). Before,
  16 of the 30 task statements had none. The domain choice on the Cards page counts the new cards on its own.
- **Deck length on the Cards page:** like a glossary round, a deck now takes 5 or 10 mixed cards of the chosen
  domain, or all of them ("All 92", "All 21"). 10 is chosen first, and the choice stays while the page is open;
  nothing is saved.
- **Glossary: 61 → 121 terms.** Every task statement now has at least 4 terms (D1 28, D2 20, D3 24, D4 24, D5 25),
  for example `onFailure`, `Shift+Tab`, `/goal`, `processing_status`, `requiresUserInteraction` and `resource_link`.
- **Second AI review of the new cards and terms:** a second AI check compared every new card and term with its source
  in the docs. It mostly found missing limits (such as "by default", "in interactive sessions" or an exception for one
  permission mode), a wrong order and terms whose definition gave the answer away. All of them were fixed. As before,
  this is not a check by a person, and every card and term names the file of the docs it comes from.

**Changed**

- **Docs as of 2026-12-16:** cards and terms that the refreshed docs contradict were corrected, among them the
  checkpoint term (only files Claude edited with its own file tools in the main conversation), `.mcp.json` (the
  approval prompt only in interactive sessions), `AskUserQuestion` (denied in `dontAsk` mode), and the card on `strict`
  with `tool_choice: any` (the guaranteed tool call holds only on models that support forced tool use). Five cards that repeated a glossary term
  now ask about another fact, and three cards without a task statement got one.
- **Glossary practice hides the term more exactly:** in "definition to term", a slash inside a term such as `/clear`
  or `.claude/rules/` no longer splits it, so ordinary words like "clear" or "rules" stay visible. Only `A / B` with
  spaces still counts as two names.

**Good to know after the update**

- **No progress is lost.** No card or term id changed and no storage key is new. Cards keep nothing; the glossary
  boxes of the 61 known terms stay.
- **Glossary figures drop, because the 60 new terms start without a box.** "Terms seen" and "safe" on the Glossary and
  Stats pages and the glossary badge count against 121 terms now.

## 0.7.0 (2026-12-16)

**New**

- **121 more questions:** the core catalog grows from 179 to 300 questions. D1 47 → 81, D2 27 → 54, D3 35 → 60,
  D4 37 → 60, D5 33 → 45, close to the weights of the Exam Guide. Every task statement now has at least 8 questions
  (7 in D5), and every scenario at least 49. Select 2 questions: 57 of 300 (19 %, before 23 of 179, 13 %). The share
  in the real exam is not published, so this is only a guide. The domain catalogs pick up the new questions on their own.
- **Second AI review of the new questions:** all 121 new questions had a second AI review against the docs, which
  also looked for two questions testing the same decision. No answer key was found wrong. One explanation (hooks and
  judgment) and a few smaller texts were corrected, 16 questions got sharper options or a new angle, and 7 were
  replaced because another question already tested the same decision. Every question now shows "Second AI review of
  <date>: no objections". As before, this is not a check by a person.

**Changed**

- **Exam Guide v1.1:** the app now cites the Exam Guide v1.1 (valid from November 2026). Domains, weights, task
  statements, scenarios and sample questions are the same as in v1.0; only registration, ID and support changed.
- **Docs refreshed:** the cached product docs behind the source quotes were fetched again. Quotes that changed wording
  were updated, a few questions got a new source, and explanations follow the current docs (plan mode, `/context`,
  globs). Some flashcards, glossary terms and study notes were adjusted the same way.

**Good to know after the update**

- **No progress is lost.** Boxes, answers, exams and backups stay as they are; no question id changed and no storage
  key is new.
- **Some figures drop, because the new questions start without a box.** The share of safe questions, the "seen"
  coverage of the ready indicator (goal 80 % of the catalog), the domain badges and the second level of the
  syllabus badge (they ask for every question), and "complete" on the Notes page all count against 300 questions now. If
  you had seen all 179, you are at about 60 % coverage. The heatmap colours, the domain lights and your mock exam
  results do not change, because they are worked out from the answers you gave.

## 0.6.0 (2026-12-15)

**New**

- **Practice menu and overview:** Practice now holds all the ways to practise. On a phone the Practice tab opens an
  overview page (`#practice`) with a tile for each: Diagnostic first (it carries "Start here" until a diagnostic was
  done), Questions, Mock exam, Browse, Cards and Glossary (with "N of 61" once a term was seen). From 640 px up the top
  bar has "Practice" with a small arrow that opens the same list as a menu: a button with `aria-expanded` and a list of
  links (no `role="menu"`). Enter, Space or the down arrow open it and focus the first link, the arrows, Home and End
  move, Escape closes it and returns the focus to the arrow, and a click outside, a chosen link and Tab out close it.
  The page behind Questions is the former Practice page and is now titled "Questions"; Mock exam opens it on its exam
  view (`#catalog/<id>/exam`), titled "Mock exam"; the switch between Round and Mock exam is gone. More keeps Search, Help and Settings, and the top bar is shorter (Glossary is in the
  menu at every width). Browse, Cards and Glossary lead back to the overview.
- **Glossary** (`#glossary`, in the Practice overview and menu, plus a link on the Cards page): 61 key terms of the exam by domain, each with a definition, a line to remember, an example and a link to its
  study note. Search and domain chips narrow the list. From 1024 px the page has a left column (progress, "Practise terms", the domains to jump to) and every term is a full card on the right. "Practise terms" starts a round of 5 or 10 terms, either term
  to definition or definition to term (the term is hidden in the text). A term that was not known comes back up to two
  times in the round. The first answer of a term moves it between boxes 1 and 5 like a question (no due dates), and
  five dots in the list show the box. The answers stay out of the statistics. The learning state is stored in the
  existing progress under the name `glossary` (keys `glossary::<term id>`, no new storage key), so backup, merge and
  "Delete all data" cover it. A backup made by this version also loads in 0.5.0, which lists the terms as questions
  with progress in the import preview. **Glossary progress** also appears on the Stats page (terms seen and safe, in total and per domain); it stays out of the exam figures. The id `glossary` can no longer be used by an imported catalog. The texts were
  written by AI from the public docs, not from the Exam Guide, and are not independently reviewed.
- **Heatmap, question type and "Where you stand":** the Stats page has a map of the 30 task statements (one row per
  domain, one cell each with its number and rate over all answers). The colour is the domain colour and only its
  strength follows the rate; under 70 % the number is red with a mark, and fewer than 3 answers is a dashed cell. A cell
  opens its title, rate, "Practise" and "Note" (arrow keys move between cells); the weakest task statement is open from the start. The map uses the full width of the page. Question type and Glossary progress sit side by side on a wide screen, and so do Mock exams and Badges. The "Recent rounds" list is gone: a round is not a fixed measure (new questions, old mistakes and weak areas differ), so its score and the "up 4 points" line said little; the rounds stay stored. Below it, "By question type" compares
  Select 1 with Select 2 (rate, questions, answers) and says how much of the catalog Select 2 is; the share in the real
  exam is not published. From 1024 px Home shows "Where you stand" under the main panel once a question was answered:
  the three readiness conditions and the map in small, with a link to Stats. Nothing is stored.
- **Badges** (`#badges`, reached from a "Badges" block on the Stats page): milestones of learning, worked out from the
  stored data each time the page opens, so nothing is saved and no new storage key exists. A domain badge for each of
  D1 to D5 has three levels (every question answered once, every question in box 4 or higher, every question in
  box 5). First Diagnostic, Exam Rehearsal (a timed mock exam handed in, passed, and the last two passed), Whole
  Syllabus (every task statement practised, every question of each answered) and Glossary (every term seen, every term in
  box 4 or higher) complete the set. Each card shows the level as text, the open condition and how far you are. A badge is a
  state, not a possession: it can go away when the data changes (a reset, a new question in the catalog). There are
  no streaks and no counts of answers or days, and nothing is announced.
- **Result pages (round, diagnostic, exam) use the width of a wide screen:** from 960 px the score sits left and the way on (next step and buttons) right, then the domains and notes left of the wrong answers, which get the larger column. Before, a 640 px column held two narrow columns. The "Home" back link is only shown below 640 px, where the top bar has no links and the tab bar is hidden on the result page; from 640 px the top bar leads home.
- **New app icon:** the favicon, the home-screen icon of a phone and the icons of the installed app (PWA) show the new artwork. The old 1.1 KB vector icon is gone: the new artwork is a picture, and an SVG wrapped around it would be 2.6 MB, so the browser tab uses `favicon.ico` and a 32 px PNG instead. The maskable icon (Android) is the artwork at 80 % on a dark ground, so a round or rounded mask does not cut it.
- **Top bar title:** "CCAR-F Study" in the bar now has the two weights of the title on Home (light CCAR-F, heavy Study).
- **Browse page** (`#browse`, in the Practice overview and menu, plus a link on the Questions page):
  every question of the core catalog with the right answers marked and the explanation, grouped by domain and task
  statement. A search field and chips (All, Mistakes, Bookmarked, D1 to D5, each with its count) narrow the list.
  On a phone a row opens in place, from 1024 px the list sits left and the chosen question right. Nothing is
  answered, counted or saved there except the star. The Exam Guide samples are not shown.
- **Bookmarks:** a star in the corner of a question in a round and in the review of a result (round and exam) marks
  it for later. The Practice page offers "Practice starred (N)" once a question is starred, for the chosen focus. A
  paused round of this kind is named "Starred" in the paused-work card. The star is stored in the existing progress
  entry of the question (new optional field `bookmark`, no new storage key). Old data has no field and counts as not
  starred. When two backups are merged, the later change of the star wins (a removed star does not come back from an
  older backup). A backup made by this version loads in 0.5.0, but 0.5.0 drops the stars. "Delete all data" and the
  reset of a catalog remove the stars with the progress.

## 0.5.0 (2026-12-14)

**New**

- **Bottom bar on phones:** Home, Practice, Notes, Stats and More are one tap away at the bottom of the screen (under
  640 px wide, also in the installed app). Practice opens the page of the main catalog with the round, the exam and
  the new Diagnostic button. More opens a sheet with Cards, Search, Help, Settings and the theme switch. The current
  tab is marked by an edge on top of the bar, not by colour alone. The bar is hidden during a round, an exam and on
  the result page.
- **Navigation from 640 px up:** the top bar links to Practice, Notes, Stats, Cards, Search, Help and Settings, the current page is
  underlined. Places are real links now (new tab, long press). Press `/` to open Search (switches off with the letter
  and digit shortcuts), and a "Skip to content" link is the first stop of the keyboard.
- **Next and previous topic** at the end of every study note, across domains.
- **Settings page** (in More on phones, in the top bar from 640 px up, `#settings`) with learning defaults (round length, share of new questions,
  repeat wrong questions, check before answering, exam mode, exam date), theme choice (Light, Dark, Device), text size,
  reduced motion, a storage overview, reset per catalog, delete all data, a list of catalogs and an About section with
  the version and a check for a new version.
- **Backup reminder:** the start page offers "Back up now" when the last backup is more than 30 days old (or missing)
  and at least 20 answers exist. It can be switched off in Settings.
- Reported questions can be exported from Settings, too.
- **Practice page rebuilt** (`#catalog/<id>`): a switch at the top shows either **Round** or **Mock exam**, so each
  has only its own setup. In Round, the page suggests your next step (the Diagnostic for a new learner, later a round in
  your weakest domain, or **Resume round** with its progress for a paused round) as the one filled button, and Start
  round is the second action. The focus of a round is one choice
  with the full names of the domains and the colour tag D1 to D5; it sits closed on the current focus and opens with
  "Change", the scenarios are behind "By scenario", and choosing one replaces the other. **Start round** is a full-width
  button that is in reach of the thumb on a phone. "Practice my mistakes" names the focus it follows and appears only
  when there is a mistake. The two switches (repeat wrong questions, check before answering) are behind "Options". The
  weak domains and the Diagnostic sit in their own card "Focused practice", which only shows what can be used.
  "Your domains" is one line until you have answered a question, and a weak domain keeps its bar at full width. In Mock exam, one **Start exam** button and the
  length and mode above it; the mode, the scenario exam and, for a running exam, a new exam and Discard are behind
  "Options". The task statements are grouped by domain (the domain with the most weak statements opens by itself), a
  whole row is one tap to practise it, and the study note is the book button next to it. Hints are one line each, and
  "How rounds work" opens the Help. The open focus choice is a two-column grid, "Options" and "By scenario" are plain
  text folds, and all buttons of a panel are full width on a phone. A paused round names what it is (for example
  "Paused round · D3"), can be discarded right there, and the setup below it is headed "New round". The weak-domains
  button is left out when the suggestion already starts the one weak domain. A task row says "Practise" and counts
  "learned" questions instead of "safe". The domain bars in "Your domains" use the colour of their domain, as on Home.
  Home says "Resume round", and the exam block is called "Mock exam" like the switch.

**Changed**

- **New domain colours** in the whole app: sapphire (D1), amethyst (D2), magenta (D3), ocean (D4) and indigo (D5), in
  light and dark mode. The mustard and fuchsia tones are gone, all five are readable as text on white and on dark
  without a special tone. The domain code is always written out, so a colour is never the only hint.
- **Notes page redesigned.** A quiet head with tabs D1 to D5, a large domain numeral, "n / m practised" and a thin bar.
  Every task statement shows how far you are ("New", "3 of 6 practised", "All practised"), computed from your answers
  (a task statement counts as practised when all its questions were answered once; the notes themselves are not
  tracked). The tabs show the exam weight of each domain, and the Notes page opens at the domain you looked at last (a
  new field in the existing settings). An open topic has the key points next to the exam traps on wide screens, the
  current-state hint comes after the traps, and Deep dive, Build it and Try a question are three separate folds (long
  ones in two columns). Under a question in Try a question, a link starts a round of that task statement, where answers
  do count; each topic also links to the "Which one when?" tables of its domain. A short jump row leads to the two
  lower sections, the "Which one when?" blocks are set apart by a line, and the exercise list is now "Hands-on
  checklist" with a count and a bar. A full browser storage shows a line under the list instead of a pop-up. The note
  about AI-written content is a closed "About these notes" line under the head.
- Backup, restore, catalog import and the exam date moved from the start page to Settings, and the version moved to
  About.
- **Settings page reworked after a design review:** a strip of jump links under the title (Rounds, Exam, Appearance,
  Data, Catalogs, About, Danger zone) that marks the section in view and fades out at the right edge, "Study" and
  "Data and app" as two groups divided by a line, and a text width that stays readable on
  wide screens. The danger zone comes last, is marked by a warning symbol, a thick border and space (never by red), its
  delete buttons have a thick border and the final dialog says "Delete all data". "Export backup first" sits above the
  warning, so you can save a backup right before deleting. Built-in catalogs carry a "Built in" tag. The result of a restore or an import stands directly
  under the buttons and a toast confirms it. "Export backup" is the main button, a line above it says how old the last
  backup is ("Last backup: 3 days ago"), an export names the saved file, and the folded storage overview has an arrow
  again. Learning is split into Rounds and Exam, hints are shorter, the reset
  dialog names the catalog on its button, and "Reduce motion" is called "Always reduce motion". A link to the Help page
  sits at the top. The saved exam date is also written out as text, the three exam modes stack in a column, and the
  keyboard shortcut switch is hidden on phones and tablets.
- Questions before something is lost (leaving a round or exam, discarding, replacing, removing, resetting, deleting,
  restoring a backup, submitting an exam) now come as a dialog of the app instead of the browser's own pop-up. The safe
  answer is first and has the focus, Escape cancels, and the dialog respects the notch and the home indicator.
- A learner who has not answered anything yet sees "Start with a Diagnostic" as the main button on the start page, with
  a line that says what it does. Afterwards it is a quiet extra button, as before.
- The start page is calmer on phones: the top bar fits in one line, and the shortcuts that moved to the bottom bar are
  gone from the page. With a paused round and a paused exam, each has its own buttons and only the exam is the main
  button. The back link to the start page is called "Home".
- **New look, first step:** neutral grey and white with a black main button, rounder corners (12 px) and the Figtree
  font, served with the app so it works offline (licence in `fonts/OFL.txt`). Each exam domain has its own colour. On
  the start page the main catalog has a rim in the five domain colours, the title mixes a thin and a bold word, and the
  days to the exam are shown as a large number. In a round, the domain tag (D1 to D5) is an outlined pill in the colour
  of its domain, answer options have a thin border (the chosen one a thicker ring), and answered options no longer
  change colour when the pointer rests on them. In the statistics, the ready indicator is the page's main card (a rim
  in the domain colours until it turns green), the percentages are large, the domains carry their tag and the "Close"
  status is a half-filled grey dot instead of an orange one. In the study notes, the task statements are one grouped
  list with a chevron on every fold-out, the tables use only hairlines, and finished exercises are crossed out. The choice buttons (questions per round, domain, scenario) are
  pills. Settings is one white card per group. The "Reset progress" and "Delete all data" buttons are plain outlined
  buttons instead of red ones, because red now only means a wrong answer; the confirmation dialogs stay. The domains
  in the result lists carry their tag. On the flashcards, the domains are a list with a
  colour dot and a chevron, and the card shows two cards behind it while more than one is left. The search field is a
  pill, the matching study notes are one grouped list, and the fold-outs of the Help page use the same chevron as
  everywhere else instead of a plus and a minus. On the catalog page, the round setup, the exam setup and the domain
  rates are white cards. In an exam, the timer and the Mark button are pills, and the timer turns into a filled pill
  (not red) when little time is left, because red only means a wrong answer. Buttons have a 1 px border, and the
  domains in the diagnostic cards carry their tag. Other pages take the new colours and font; their layout follows in
  later steps.
- **Reset progress** moved from the Practice page to Settings, where it was already offered for each catalog.
- After you answer, the explanation repeats the text of the answer (in rounds, in exam review and in "Try a
  question"), so you do not have to scroll back up. On a wide screen it stays hidden because the answers are beside it.
- The exam header on phones is shorter: the first answer is higher on the screen.
- The result page and the rating note say **Wrong** instead of "Again" for a wrong answer.
- Study notes have a readable line length on wide screens.
- The statistics table shows a dash for too little data and the name of each domain.
- The app starts in dark mode when your device is set to dark and you have not chosen a theme yet.
- Disabled buttons keep their look at 45 % opacity, and the search field has a clearer border.
- **Home redesigned:** a dark header from edge to edge with a soft glow of the five domain colours (the top bar lies on it) and
  the title "CCAR-F Study" in one large line, and below it a panel with two large figures (questions seen, and how many of the three conditions of the ready indicator are met), one
  recommended next step and a list of the five domains with the share of their questions seen. The next step is the
  Diagnostic for a new learner, later a round in your weakest domain (or the domain with the fewest questions seen). The
  catalog description, including the note that the questions are drafted by AI, runs across the full width at the bottom
  of the panel. Further catalogs come under "More catalogs", followed by a dashed "Add a catalog" tile that opens the
  catalog import in Settings.
- **Stats page redesigned** (`#stats`): the dark header of Home with the title "Your progress" and "n / 3 readiness
  criteria met", each criterion with its own number (domains on target, questions answered once, timed exams passed).
  The panel below shows the rate of your last 100 answers with a small trend line and the target, the total over all
  answers, and one sentence about your weakest domain with "Practice D3" and "Study notes D3" (or "Start a round"
  when nothing is answered yet). The header names the domains that are still missing. The trend line prints its scale
  and the target sits on its dashed line. Each domain is a row with its coloured bar, a tick at the 70 % target and one
  status (weak area, below target, on target, not enough data) instead of a table with two verdicts; only the weakest
  domain is red, every domain under the target offers "Practice Dn", and "Weakest first" puts the rows in order of
  need. Rounds start with their average and how far it moved and show the newest five ("Show all 8 rounds" for the
  rest). Exam simulations show a tick at the 72 % pass line and the verdict first, then the rate of each domain with
  the lowest one marked and a "Practice Dn" next to it. Further catalogs keep their own statistics, folded under
  "More catalogs" (a catalog with one fixed round shows no readiness criteria). Reported questions appear only when
  there are some, name their domain and task statement, lead to the study notes and ask before a report is removed.
  The bars have names for screen readers, and dates read "14 Dec". "Practice" is spelled the same everywhere.
- **Cards page redesigned** like the Notes page. The head is the same: a tab line (All, D1 to D5 with the exam weight)
  and the large numeral with the name and the number of cards, then one "Start n cards" button and "What is inside",
  the task statements of the chosen domain with their number of cards. One short note says the cards are AI-written,
  not independently reviewed and that nothing is saved. In a deck, a bar with "5 / 12 done" shows the progress, and the
  card is an index card with a tab edge, the domain and task statement, a Question and an Answer part and a short turn
  (off with reduced motion). After turning a card, the keys 1 or left arrow mean Again and 2 or right arrow mean Got it
  (the digits follow the letter and digit shortcuts in Settings); the keys show in the buttons only with a keyboard.
  The focus moves to the answer and to the next card, so keyboard and screen reader users do not lose their place. On
  phones the buttons stay above the tab bar. At the end, the page says how many cards needed another look (kept only
  on screen, nothing is stored) and offers Start again, Other domain and Practice. Leaving a deck that is more than
  half done asks first, and the domain you came from is chosen again.
- **Result page redesigned** (`#end`, after a round, a diagnostic or a mock exam). The head is built like the Notes
  page and has no coloured rim, no glow and no card: a bar with "Home", the score as a large numeral with its sentence
  ("Below the pass line", "Round complete"), a thin bar (a mock exam shows the 72 % pass line on it), the facts, one
  sentence about the next step and one filled button.
  - **"Practice my mistakes (N)"** is the first action of a round and of an exam, and each domain with a missed
    question has its own "Practice D3". The domains are listed weakest first.
  - **The review is shorter and can be filtered.** Each row shows the domain, the task statement and what happened
    ("Wrong", "Incomplete", "Not answered") and cuts the question after two lines. A heading counts the questions,
    chips filter by status or domain (only chips that narrow the list), and "Review N" in the head jumps to it. On a
    phone the review comes before the boxes.
  - **Plainer statements:** the boxes are one line ("After this round: 8 in box 1 · 2 in box 2."), the confidence is
    one line without the wrong answers, a first round no longer says "No weak areas right now" (it says that there
    are too few answers), the pace of an exam shows from five answers on, and the pass line sentence names the
    distance in points. The diagnostic result no longer lists the domains twice.
  - The page ends above the home indicator of a phone (`env(safe-area-inset-bottom)`).
- **Round and exam screens redesigned** (the running view, `#run`):
  - A question is a card: the domain tag and the scenario title share one line, and on a phone the text is cut after
    three lines with "Read all", so the first answers are on screen. An open scenario stays open for the next
    question of the same scenario. All fold-outs use one chevron.
  - Progress shows right and wrong by shape too: one thin segment per question, centred and the same in every round
    (practice, mistakes, weak domains and the Diagnostic), whatever its length. An open one has an outline, a wrong
    one is taller and hatched. The round overview cells carry a tick or a cross.
  - After an answer the screen scrolls so the end of the options stays in sight above the verdict. The rating
    ("How well did you know it?") sits under the verdict, so the bottom bar keeps one height. Wording is plainer
    ("Counted as wrong.", "It comes back in a later round."). Chosen options in a Select 2 question keep their letter.
  - Hovering an option only changes its border (a filled option means selected), source links have a 44 px tap area,
    and the site links are lighter during a run.
  - **Exam:** you can move on without an answer and open any question from the overview (unanswered questions still
    count as wrong). Mark and Overview moved into the bottom bar, the overview has its own bar with Back and Submit,
    marked questions are cut to two lines, and the pace line appears after five answers. Mark and Overview show their
    words from 460 px wide, below that only the icon. The exam always shows the whole question (only rounds cut it on a phone). A screen reader is told when
    10 minutes and 1 minute are left; the timer itself looks as before.
  - **On a touch screen "Check before answering" is on by default**, so a tap while scrolling no longer counts at
    once. A choice you saved earlier is kept, and Settings can switch it off.
- **Diagnostic page reworked** (`#diagnostic`). The head is the one of the result page, the page is one column also on a
  wide screen. A saved result shows when it was taken as a caption ("Taken 3 days ago", the date beside it); after 30
  days a notice above the rows says it may no longer fit and "Take the diagnostic again" becomes the filled button. A
  paused diagnostic is shown with "Resume diagnostic" as the main action. The domains are listed weakest first, in the
  rows of "By domain" with the colour of the domain in the bar, and "Start here" sits above the name. One button
  ("Practice D3 first") names where to start, the rows carry a quiet Practice link and a domain answered right
  throughout has none. On a phone the main button is full width; before the first result it sits at the bottom of
  the screen, above the tab bar. Texts are plainer: "Only 1 answer: a domain is rated from 2.", "Finishing replaces
  the saved result.", a link to Practice when everything was right and a reason and a link when no catalog can be
  diagnosed. With a saved result, Home and Practice say "See your diagnostic" instead of "Start with a Diagnostic". The
  result page no longer repeats where to start under its head and links to the Diagnostic page.
- **One set of words across the app:**
  - "Weak area" now means the lowest domain under the target everywhere, as on Stats. The other domains under the
    target say "Below target", so Practice shows one red label instead of five. The task statements follow the same
    rule: only the weakest one is "Weak area", its domain opens by itself, and a domain counts "2 below target". Home says "2 domains below target",
    and the focused round is called "Practice domains below target".
  - A domain percentage always names its unit: "68 % seen" on Home, "32 % correct" on Practice, "27 % of the exam" on
    Notes and Cards. The domain tabs of Notes and Cards no longer show the exam weight.
  - "Seen" means answered at least once on every page (Home, Notes, Stats readiness). A Notes domain counts task
    statements as "complete" when all their questions were seen.
  - "Mock exam" replaces "exam simulation", "Home" replaces "start page", "Notes" replaces "Study notes", and actions
    on a task statement say "task 1.1".
  - The Practice page is titled "Practice" with the catalog name under it, the Stats page "Your stats".
  - The result pages lead "Back to Practice" (the page of the round's catalog) instead of "Back to catalogs" to Home.
  - The round result says "8 to repeat · 2 in progress · 1 learned" instead of naming boxes.
- **One page head:** every page except Home and Stats starts with the same large title at the same place. Pages that
  are no tab (Cards, Search, Help, Settings, Diagnostic, the result) have "‹ Home" above it, the tab pages Practice
  and Notes have none. Settings and Diagnostic keep a narrower reading column on a wide screen, aligned to the same
  left edge. In every domain list the domain code is coloured text, as on Home; the outlined pill is kept for the
  domain tag on a question, card or review.
- **Paused round and exam:** Home and Practice show the same block: one line and bar each ("Paused exam · 12 of 60
  answered · 1:20:00 left", "Paused round · Task 1.1 · 3 of 5 done"), one filled button (Resume exam when both wait)
  and quiet links for the rest. While something waits on Home, the block is the only action of the catalog.
- **Result pages:** the filled button starts the domain the sentence names ("Start with D3" → "Practice D3"); Practice
  my mistakes moves to the links. The paused "weak" round is called "Below target", like its button.
- **Leaving and coming back:** every pause (the Pause button of a round, its overview or an exam, or Back) shows the
  same toast above the tab bar; before, the Pause buttons left a line at the end of Home, out of view on a phone. The
  result pages link to Stats. Both run screens say "Previous" instead of "Back" for the previous question, and the
  exam opens its overview from the counter at the top right, as a round does. Settings says that its round length
  is the same choice as on the Practice page. Home calls its second figure "Readiness".
- **Type scale:** the big numerals of Notes and the result pages, the small figure next to them and the Stats title
  are now named steps of the design system. The readiness figure on Stats uses the normal figure size, the end figure
  and the card text of Cards use existing steps, and the target label of the trend line grows from 11 to 12 px.

**Fixed**

- On phones, a search example such as "prompt caching" no longer runs out of its chip: only groups of short chips
  (round length, theme, text size) share the width evenly, every other group wraps. On very narrow phones (under
  360 px) the Help topics stand in one column, so "Exams and progress" fits.
- Text in the top bar and on the start page buttons no longer overflows or wraps on narrow phones.
- Hover colours no longer stay on a tapped button on touch screens.
- Safe areas: bars, toast and content respect the notch in landscape too, and the toast no longer hides behind the
  bottom bar.
- Domain and scenario buttons in the catalog no longer leave single buttons alone on a second line.
- The Practice page has a clean heading outline (Round, Focused practice and their parts), no "Home" back link on a
  tab page, and a plain line instead of "Only 0 questions available" when a focus has no questions.
- A paused round no longer warns that a new round replaces it without offering to resume it.
- No word stands alone on the last line of a hint.

## 0.4.0 (2026-12-13)

**New**

- **Flashcards:** a new screen (`#cards`, button on the start page) with 32 cards for plain facts, such as the possible
  `stop_reason` values, hook events, MCP scopes and batch limits. Pick a domain, flip a card, then press Again (the
  card comes back later in the same session) or Got it. Progress is not saved: closing the screen starts over. The
  cards were written by AI from the public docs and are not independently reviewed.
- **Deeper study notes:** all 30 task statements now have a collapsible **Deep dive** and a **Build it** exercise with
  steps, hints and what you should see, next to the short notes. The new texts were written by AI from the public docs
  and are not independently reviewed.
- **Try a question:** every study note with questions has a question of its own task statement. Answer it, read the
  explanation, press Next question for another one. Nothing is saved: no progress, no boxes, no statistics.
- **Search** also finds words in the deep dives and Build it exercises.
- **Review label on every question:** after you answer, a line under the explanation says "Second AI review of
  <date>: no objections" or "Not independently checked yet". The review is a second AI pass against the cached docs,
  not a check by a person. Imported catalogs show no label.

**Fixed**

- 11 questions of the core catalog were corrected after the review (wording and explanations; the right answers and
  your saved progress are unchanged).

**Behind the scenes**

- `npm run check-catalog` also checks that every flashcard names a file of the cached docs.
- `src/data/question-reviews.ts` holds the review dates, kept apart from the question objects.

## 0.3.0 (2026-12-13)

A new technical base: the app is now written in TypeScript with React and built with Vite. No new features. Your saved
progress, imported catalogs, reports and settings are read as before.

**Changed**

- **Opening the app from a file no longer works.** Use the web address, or `npm run dev` and `npm run preview` when
  working on it. Installing and offline use work as before.
- **Reload keeps your place on a catalog page:** the address now holds the screen (`#catalog/<id>`, `#learn/<id>`,
  `#stats` and so on), so a reload on a catalog opens that catalog instead of the start page. A round or an exam is
  still resumed from the start page.
- **Update bar:** the new version is installed in the background and waits until you press Reload. Older caches,
  also those of version 0.2.0, are deleted when the new version starts.
- After "Export progress" a short message also appears at the bottom, because the note on the start page can lie out of
  sight.

**Fixed**

- **Search** now also finds words in the explanations of the single answer options. Before, only the main explanation
  of a question was searched.
- **Study note link** after a wrong answer also works for questions of imported catalogs that name a task statement.

**Behind the scenes**

- All logic has unit tests (nearly 600), the screens have tests with React Testing Library, and a test reads data
  written by version 0.2.0 (rounds, an exam, backup file) to make sure nothing is lost.
- The site is built and published by a GitHub Actions workflow. Dependabot keeps the packages and the actions up to
  date.
- `npm run check-catalog` checks the source quotes of the core catalog against the local Exam Guide and the cached docs.

## 0.2.0 (2026-11-13)

New learning aids, a simpler rating and many fixes. The first version with study notes.

**New**

- **Study notes:** short notes for all 30 task statements of the Exam Guide, with exam traps, links to the docs, "which
  one when" tables, a "build it once" checklist (47 exercises) and a Practice button for each task statement. Written by
  AI from the docs of 20 Oct 2026 and not independently reviewed.
- **Search** in the top bar: finds words in the study notes and in the explanations of the questions.
- **Diagnostic:** a 20-question round across the domains. It names the weakest domains with a Practice button each. The
  last result is saved on its own page.
- **Three exam modes:** 120 minutes as before, no time limit, or review mode with an explanation after each answer. A
  pace hint and a time summary help in the timed exam.
- **Exam date:** set it under "More" and the start page shows how many days are left.
- **Browser Back button and swipe gesture** now go one screen back. Back from a round or exam asks first and pauses it.
- **Practice by task statement**, and links between wrong answers, statistics and the matching study note.
- **Check before answering:** a switch so that tapping an answer only selects it. Useful on a phone.

**Changed**

- **Rating after a right answer:** Guessed, Unsure or Sure (before: Guessed, Hard, Good, Easy). Guessed counts as wrong
  and sends the question to box 1. Unsure keeps its box. Sure moves it up one box. Keys 1, 2 and 3 rate. Enter never
  rates. Paused rounds with the old names still resume.
- **"Practice my mistakes"** holds the questions in box 1: answered wrong, guessed, or right but rated Unsure on the
  first try.
- **Statistics** count all your answers without a limit, also with imported catalogs. "By task statement" shows how many
  questions are safe (box 4 or higher).
- **Backup with two devices:** answers counted on each device are added up, so phone and laptop both count.
- **Start page:** the "Practice by domain" cards are gone (the domain choice in the round setup does the same). Import
  and the exam date moved to "More". The main button of a catalog is now "Practice". The Help page covers all functions.
- **Ready indicator:** it says it is orientation only. A domain needs 10 answers before it counts as weak.
- **Honest wording:** the core catalog is described as drafted by AI with source quotes checked by script, not
  independently reviewed.

**Fixed and improved**

- Backup restore checks every record and escapes all values. A failed save is reported. A merge is all or nothing.
- The exam pass check is exact: 44 of 60 passes, 43 does not.
- Damaged paused rounds or exams no longer break the start page. The update check, offline cache and security settings
  are more robust.
- Better contrast for button borders, larger tap areas for switches and small buttons, keyboard and screen reader
  improvements, and no sideways scrolling in the task statement list on a phone.
- Backup, template and report downloads use one safer download routine.
- After an answer the page scrolls to "Correct" / "Not quite" instead of landing in the middle of the explanation, and
  rating the answer no longer makes it jump.
- The title in the top bar leads to the start page (a running round or exam is paused after a question).
- The diagnostic result no longer offers "Next round"; pick a domain or go back to the catalogs.
- Exam screen on a phone: the question counter and pace hint stay readable, the buttons sit on their own line.
- Setting the exam date on a phone no longer closes the date picker or scrolls the page.

**Saved data**

- New keys in this browser: `ccarf.device.v1` (device id, not in the backup), `ccarf.diagnostic.v1` (last diagnostic
  result) and `ccarf.practice.v1` (ticked exercises).
- Progress entries get an optional `byDevice` counter, and settings, exams and results get optional mode fields. Backups
  stay version 1. Old backups and saved data still load. Counters from before this version are kept as before (the
  larger value wins).

## 0.1.0 (2026-11-12)

First published version.

- Learning rounds of 5, 10, 15 or 20 questions with instant explanations and sources, five boxes (Leitner system), pause
  and resume, round overview, optional repeat of wrong questions (up to 3 times).
- Ratings after a right answer: Guessed, Hard, Good, Easy. A guessed answer does not count as right in the statistics.
- Practice my mistakes, and Practice weak domains (a round only from the domains below 70 %).
- Rounds by domain or by scenario (S1 to S6). The scenario texts are the full text of the Exam Guide.
- Exam simulation: 60 questions in 120 minutes, weighted by domain, marking, overview, pause, discard, automatic submit.
  The scenario exam works like the real one: 4 of the 6 scenarios at random.
- Statistics: rate for the last 100 and for all answers, per domain, per task statement (30, from the Exam Guide), weak
  areas, coverage, recent rounds and exams, ready indicator.
- Core catalog (179 questions), one catalog per domain, the 12 sample questions of the Exam Guide, and your own catalogs
  by JSON import with a Help page, template and AI prompt.
- Export and restore (merge) of your progress, light and dark theme, installable app that works offline, update bar for
  new versions.
