/* Domain 3 of the core catalog (see catalog.ts) */
import type { Question } from "../../types";
import { examGuideSource } from "./catalog";

export const D3_QUESTIONS: Question[] = [
  {
    id: "core-d3-001",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your team's coding standards for naming, error handling and test layout were set up by the tech lead two months ago, and Claude Code has followed them consistently for the tech lead ever since. A developer who joined last week cloned the same repository, uses the same Claude Code version, and reports that Claude ignores the standards entirely. The repository contains no CLAUDE.md files. What is the most likely cause, and how do you fix it?",
    options: [
      "Claude Code has not indexed the new clone yet; the developer should run /memory once in the repository so that the project's memory files are loaded.",
      "The standards are in the tech lead's user-level ~/.claude/CLAUDE.md; move them into a CLAUDE.md at the project root and commit it.",
      "The standards are in a path-scoped rule whose glob does not match the new developer's files; widen the rule's paths pattern to \"**/*\".",
      "The new developer's own ~/.claude/CLAUDE.md overrides the team configuration; delete that file so that the team's standards take effect.",
    ],
    correct: [1],
    explanation:
      "The clue is that only the tech lead gets the standards, although both developers use the same repository and version. Claude Code loads CLAUDE.md files at several levels: user, project and directory. The user-level file ~/.claude/CLAUDE.md exists only on one machine and is never shared through version control. Moving the standards into a CLAUDE.md at the project root and committing it makes them available to every developer who clones the repository.",
    optionExplanations: [
      "/memory shows the memory files that apply here; it cannot load a file that only exists on another machine. (Current docs: /memory lists and opens memory files, /context all lists the memory files that actually loaded.)",
      "User-level instructions are not shared through version control; a committed project-level CLAUDE.md reaches every team member.",
      "A rule file committed in the repository would apply to both developers in the same way, so it cannot explain why only one of them sees the standards.",
      "There is no team configuration in the repository to override; the standards exist only on the tech lead's machine.",
    ],
    source: examGuideSource(
      "3.1",
      "instructions in ~/.claude/CLAUDE.md are not shared with teammates via version control",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "User instructions | ~/.claude/CLAUDE.md, or CLAUDE.md in the directory you set as CLAUDE_CONFIG_DIR | Personal preferences for all projects | Code styling preferences, personal tooling shortcuts | Only you (all projects)",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Project architecture, coding standards, common workflows | Team members via source control",
      },
    ],
  },
  {
    id: "core-d3-002",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      'To keep context small, you moved the Terraform conventions out of the root CLAUDE.md into .claude/rules/terraform.md with the frontmatter paths: ["terraform/*"]. When you edit terraform/main.tf, Claude follows the conventions. When you edit terraform/modules/network/vpc.tf or terraform/envs/prod/backend.tf, it does not. The conventions should load automatically, but only for Terraform files. What should you change?',
    options: [
      "Move the Terraform conventions back into the root CLAUDE.md, so that they are loaded in every session regardless of the file being edited.",
      'Change the pattern to "terraform/**/*", so that the rule also covers the nested directories below terraform/.',
      "Add a CLAUDE.md to terraform/modules/network/ that imports terraform.md with @import, so that the network module picks up the conventions.",
      "Run /memory before editing Terraform files, so that Claude Code reloads all rule files and applies the conventions to the session.",
    ],
    correct: [1],
    explanation:
      "Path-scoped rules in .claude/rules/ load only when the edited file matches a glob pattern in the paths frontmatter, which is why the Terraform conventions no longer cost context elsewhere. The pattern terraform/* matches only files directly inside terraform/. Changing it to terraform/**/*, as in the guide's example, also matches nested directories such as modules/network and envs/prod, while the rule still stays out of non-Terraform work. The Claude Code docs' pattern table shows the same difference: src/**/* matches all files under src/, while a single * stays in one directory.",
    optionExplanations: [
      "The root CLAUDE.md is always loaded, which brings back the irrelevant context you wanted to remove for non-Terraform work.",
      "In a pattern with a directory such as terraform/*, the single * matches only files directly in terraform/, while ** also matches nested directories; the guide's example uses terraform/**/*.",
      "This fixes only one directory; terraform/envs/prod and every future module would still miss the conventions.",
      "/memory lets you check which memory files are loaded, but it does not change which files a glob pattern matches.",
    ],
    source: examGuideSource(
      "3.3",
      'Creating .claude/rules/ files with YAML frontmatter path scoping (e.g., paths: ["terraform/**/*"])',
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Rules can be scoped to specific files using YAML frontmatter with the paths field. These conditional rules only apply when Claude is working with files matching the specified patterns.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Use glob patterns in the paths field to match files by extension, directory, or any combination:",
      },
    ],
  },
  {
    id: "core-d3-003",
    domain: "D3",
    objectives: ["O13"],
    scenario: "s5",
    question:
      "Claude Code already reviews every pull request in your CI pipeline in non-interactive mode and writes its findings as free text into the job log. The team now wants two improvements: findings should appear automatically as inline comments on the changed lines, and when developers push follow-up commits, the review should not post the same comments again. Which TWO changes achieve this? (Select 2)",
    options: [
      "Ask Claude in the prompt to format each finding as a Markdown table row with file, line and comment, and parse that table in the pipeline.",
      "Have the CLI return its findings as JSON that is validated against a schema with file, line and message fields, and post them from the pipeline.",
      "Have the same session that generated the code changes also review the follow-up commits, since it already knows which issues were raised.",
      "On each re-run, pass the findings of the earlier reviews into the prompt and ask Claude to report only issues that are new or still unresolved.",
      "Have the pipeline compare the text of each new finding with the existing PR comments and skip exact matches before posting anything.",
    ],
    correct: [1, 3],
    explanation:
      "Two different problems need two different changes. Automated posting needs machine-readable output: --output-format json combined with --json-schema makes Claude Code return findings in a defined structure with file, line and message, which the pipeline can post as inline comments. Avoiding duplicates needs knowledge of what was already reported: including the findings of earlier reviews in the prompt lets Claude report only issues that are new or still unresolved.",
    optionExplanations: [
      "A Markdown table in free text is written for humans and is not a dependable format for automated posting.",
      "--output-format json with --json-schema produces machine-parseable findings that can be posted reliably as inline PR comments.",
      "A session is less effective at reviewing its own changes than an independent instance, and this does not prevent duplicate comments.",
      "With the earlier findings in context, Claude can leave out issues that were already reported, which avoids duplicate comments.",
      "This is brittle: the same issue phrased slightly differently is posted again, because the review itself does not know what was already reported.",
    ],
    source: examGuideSource(
      "3.6",
      "Including prior review findings in context when re-running reviews after new commits",
    ),
    docs: [
      {
        label: "Claude Code docs: Headless / programmatic usage",
        url: "https://code.claude.com/docs/en/headless.md",
        quote:
          "To get output conforming to a specific schema, use --output-format json with --json-schema and a JSON Schema definition.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "A fresh reviewer does help, because it hasn't seen your reasoning, which is a different thing from delegating.",
      },
    ],
  },
  {
    id: "core-d3-004",
    domain: "D3",
    objectives: ["O14"],
    scenario: "s2",
    question:
      "Your team uses a project skill, /analyze-deps, that maps the dependencies of a package and prints a detailed report of 2,000 to 3,000 lines. Developers usually run it early in a session and then continue with the actual change. They report that, after running the skill, Claude Code loses track of instructions given earlier and the context fills up quickly. Only the skill's conclusions are needed afterwards, and the fix must not rely on developers taking an extra step after each run. What should you change?",
    options: [
      "Add allowed-tools to the skill's frontmatter, so that the skill can only use read-only tools while it analyzes the dependencies.",
      "Ask developers to run /compact right after the skill finishes, so that the long report is summarized before they continue working.",
      "Add context: fork to the skill's SKILL.md frontmatter, so that it runs in an isolated sub-agent context and returns only its result.",
      "Move the dependency analysis instructions into the project CLAUDE.md, so that Claude has them available from the start of every session.",
    ],
    correct: [2],
    explanation:
      "The skill's verbose output lands in the main conversation, where it crowds out earlier instructions and consumes context. Setting context: fork in the skill's frontmatter runs it in an isolated sub-agent context, so the detailed exploration stays there and only the result comes back. Developers keep their session clean without any extra step, and the skill's logic does not need to change, only one line of its configuration.",
    optionExplanations: [
      "allowed-tools concerns which tools the skill may use without friction, not where its output ends up. (Current docs describe it as pre-approving tools; a separate disallowed-tools field removes tools.)",
      "/compact reduces context after the fact, but it is exactly the extra manual step the requirement rules out, and it may drop details still needed.",
      "A forked context isolates verbose output from the main session automatically, which is exactly the problem described.",
      "CLAUDE.md is always loaded; it would add the instructions to every session but still put the report into the main context.",
    ],
    source: examGuideSource(
      "3.2",
      "Using context: fork to isolate skills that produce verbose output",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote: "Add context: fork to your frontmatter when you want a skill to run in isolation.",
      },
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Unlisted tools: Claude can still call tools that aren't listed, under your permission settings.",
      },
    ],
  },
  {
    id: "core-d3-005",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s2",
    question:
      "Your team must move 70 background jobs from a cron-based scheduler to an event queue. Two approaches are possible: wrapping the existing jobs in a compatibility layer, or rewriting each job as an event consumer; they need different monitoring and retry infrastructure. In a similar change last quarter, Claude converted 25 jobs in direct execution before it became clear that the other approach was needed, and the work was redone. Which workflow should you use this time?",
    options: [
      "Explore the jobs in plan mode and settle the approach first, then leave plan mode and carry out the agreed plan.",
      "Use the Explore subagent to list all 70 jobs, then rewrite each job as an event consumer in direct execution, one job at a time.",
      "Ask Claude to implement both approaches on separate branches in direct execution, and keep whichever branch passes the tests first.",
      "Use direct execution, but tell Claude in the first prompt to list the jobs and choose an approach before it starts changing files.",
    ],
    correct: [0],
    explanation:
      "The task combines an architectural decision with a lot of mechanical change. Plan mode is meant for the first part: exploring the codebase safely and choosing between approaches before anything is changed, which prevents the costly rework seen last quarter. Once the plan is agreed, direct execution is the efficient way to carry out the well-understood changes. Combining both uses each mode for what it does best.",
    optionExplanations: [
      "Planning the decision first and then executing the agreed plan avoids rework without slowing down the implementation.",
      "Listing the jobs helps, but this skips the decision between the two approaches, which is what caused the rework last time.",
      "Implementing both approaches doubles the work and still decides by trial instead of by analysis of the codebase.",
      "Asking for a decision first helps, but in direct execution Claude may start changing files before the approach has been explored and agreed; plan mode has Claude research and propose a plan first, and edits through its file tools usually wait for your approval.",
    ],
    source: examGuideSource(
      "3.4",
      "Combining plan mode for investigation with direct execution for implementation",
    ),
    docs: [
      {
        label: "Claude Code docs: Permission modes",
        url: "https://code.claude.com/docs/en/permission-modes.md",
        quote: "Plan mode tells Claude to research and propose changes before starting the work.",
      },
      {
        label: "Claude Code docs: Common workflows",
        url: "https://code.claude.com/docs/en/common-workflows.md",
        quote: "For changes you want to review first, switch to plan mode.",
      },
    ],
  },
  {
    id: "core-d3-006",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s2",
    question:
      "You ask Claude Code to write a function that converts log lines from three legacy services into one normalized format, and you explain the target format in your message: timestamps, severity mapping and multi-line stack traces. After three iterations the results still differ each time: one version keeps time zones, another drops them, and stack traces are sometimes merged into one line and sometimes split. What is the most effective next step?",
    options: [
      "List all the inconsistencies you noticed in one detailed message, so that Claude can fix them together in the next iteration.",
      "Switch to plan mode, so that Claude first writes a design document for the converter before it changes the implementation again.",
      "Ask Claude to explain back in its own words how it understands the format, and continue only once its explanation matches yours.",
      "Paste two or three real log lines and, for each of them, the exact normalized line you expect the function to produce.",
    ],
    correct: [3],
    explanation:
      "The results vary because your explanation of the format can be read in more than one way. Concrete input and output examples are the most effective way to communicate an expected transformation in that situation: a few real log lines with their exact normalized output settle details such as time zones and stack trace handling that the description leaves open. Listing the problems or restating the requirement still describes the format indirectly.",
    optionExplanations: [
      "Collecting the issues in one message helps when they interact, but it still describes the target format in words, which is what failed.",
      "Plan mode suits complex, multi-file decisions; here the requirement itself is unclear, and a design document would restate it in words.",
      "A restated understanding can surface misunderstandings, but it is still a description and does not fix the exact output format.",
      "Concrete examples show the exact expected result, including the edge cases the explanation did not settle.",
    ],
    source: examGuideSource(
      "3.5",
      "Concrete input/output examples as the most effective way to communicate expected transformations",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          'A specific prompt helps for the same reason, because it gives Claude information it doesn\'t already have. If you name the file, describe the symptom, and say what "fixed" looks like up front, you usually save yourself a round of corrections later.',
      },
    ],
  },
  {
    id: "core-d3-007",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Six service teams share one repository. The root CLAUDE.md has grown to 1,800 lines covering every team's conventions, and every session loads all of it. Each team wants to decide in its own service directory which conventions apply there. Several conventions, such as error codes and API versioning, are shared by most teams, and nobody wants copies that drift apart. Which setup fits best?",
    options: [
      "Copy the relevant sections into a CLAUDE.md in each service directory, so that every service contains exactly the conventions it needs.",
      "Keep each convention in its own file, and let each service's CLAUDE.md pull in the files that team needs with @import.",
      "Turn every convention into a skill, so that developers invoke the right conventions when they start working in a service.",
      "Keep one rule file per convention in the central rules folder, each listing the service directories it applies to.",
    ],
    correct: [1],
    explanation:
      "The requirements are: each service gets only its relevant conventions, shared conventions exist once, and each team decides for its own service. Conventions in separate files, imported with @import into each service's CLAUDE.md, meet all three: the team chooses the imports, shared files are maintained in one place, and the root file no longer loads everything. Path-scoped rules would also avoid copies, but the decision would sit in central rule files instead of with the teams.",
    optionExplanations: [
      "Copies give each service its own conventions but drift apart over time, which the teams want to avoid.",
      "@import keeps CLAUDE.md modular: shared conventions exist once, and each team chooses what to include.",
      "Skills load on demand, while conventions should apply automatically whenever someone works in a service.",
      "Path-scoped rules avoid copies, but which service uses a convention is then decided in central files, not by the team.",
    ],
    source: examGuideSource(
      "3.1",
      "Using @import to selectively include relevant standards files in each package's CLAUDE.md",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "CLAUDE.md files can import additional files using @path/to/import syntax. Imported files are expanded and loaded into context alongside the CLAUDE.md that references them.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Instead of loading them at launch, Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory.",
      },
    ],
  },
  {
    id: "core-d3-008",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your team's project skill /release-notes writes release notes in the team's format. One developer also needs an internal changelog with ticket links for their weekly report. Their first attempt edited the shared skill, and the next day two teammates published release notes containing internal ticket links. The developer will keep using the team's standard /release-notes for public releases. How should they set up the internal version?",
    options: [
      "Add a parameter to the shared skill that switches the internal changelog on, and tell teammates to always leave it switched off.",
      "Edit the shared skill again, but this time on a personal branch that the developer never merges into the main branch.",
      "Create a personal skill also named /release-notes in their home directory, so that it applies only on their own machine.",
      "Copy the skill into the skills folder in their home directory, give it its own name, and add the changelog there.",
    ],
    correct: [3],
    explanation:
      "Personal variants belong in the user-level skills directory in the developer's home folder, which is not shared through version control, so teammates are not affected. Giving the copy its own name keeps it clearly separate from the team's skill, so the developer can still run the standard /release-notes for public releases and the internal version for the weekly report.",
    optionExplanations: [
      "A switch puts the internal option into everyone's skill; one wrong invocation leaks ticket links again.",
      "A personal branch of the shared skill drifts from the team's version and is easy to merge by accident.",
      "With the same name, the developer can no longer reliably run the team's standard version for public releases; the guide recommends different names.",
      "A differently named personal skill leaves the shared skill untouched, and both versions remain available to the developer.",
    ],
    source: examGuideSource(
      "3.2",
      "creating personal variants in ~/.claude/skills/ with different names to avoid affecting teammates",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Create a directory for the skill in your personal skills folder. Personal skills are available across all your projects.",
      },
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Enterprise over personal, and personal over project. With deploy in both ~/.claude/skills/ and the project's .claude/skills/, /deploy runs the personal one",
      },
    ],
  },
  {
    id: "core-d3-009",
    domain: "D3",
    objectives: ["O15"],
    scenario: "s5",
    question:
      'Claude Code generates unit tests in CI for every pull request, and developers reject 60% of them. Typical review comments: "duplicates test_refund_partial in test_refunds.py", "already covered by test_coupon_expiry", "use make_order() from conftest instead of building Order by hand" and "we never build fixtures inline". Which TWO changes address these rejections most directly? (Select 2)',
    options: [
      "Include the test files that already exist for the changed modules in the prompt of each CI run.",
      "Ask Claude to generate twice as many tests per change, and let the pipeline keep only those tests that pass on the first run.",
      "Run the test generation in plan mode, so that Claude lists the scenarios it intends to cover before it writes any test code.",
      "Write the team's test conventions and shared helpers such as make_order() into the CLAUDE.md that the CI run loads.",
      "Generate the tests with a second, independent Claude instance, so that they are not influenced by the code author's reasoning.",
    ],
    correct: [0, 3],
    explanation:
      "The comments point to two different gaps. Duplicates appear because Claude cannot see what the existing tests already cover; including those test files in the prompt lets it add only new scenarios. Hand-built objects appear because Claude does not know the team's helpers and conventions; documenting them in the CLAUDE.md that CI loads gives every run that project context. More tests, a planning step or another instance do not supply the missing information.",
    optionExplanations: [
      "With the existing tests in context, Claude can avoid scenarios that are already covered.",
      "Passing tests can still be duplicates and still ignore the helpers; this only increases the volume to review.",
      "A list of planned scenarios still lacks knowledge of the existing tests and the team's helpers.",
      "CLAUDE.md is how CI-invoked Claude Code learns the team's testing conventions and available fixtures.",
      "An independent instance helps reviews catch subtle issues, but it has the same missing knowledge about existing tests and helpers.",
    ],
    source: examGuideSource(
      "3.6",
      "Providing existing test files in context so test generation avoids suggesting duplicate scenarios",
    ),
    docs: [
      {
        label: "Claude Code docs: GitHub Actions",
        url: "https://code.claude.com/docs/en/github-actions.md",
        quote:
          "Create a CLAUDE.md file in your repository root to define code style guidelines, review criteria, project-specific rules, and preferred patterns.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote: "follow the pattern in HotDogWidget.php and build a calendar widget",
      },
    ],
  },
  {
    id: "core-d3-010",
    domain: "D3",
    scenario: "s2",
    question:
      "Your team's /new-endpoint skill scaffolds a REST endpoint and needs a resource name and an HTTP method. Usage logs show that in 40% of runs developers type /new-endpoint without arguments; Claude then guesses the resource from the open file, and a third of those scaffolds land in the wrong module. Most runs without arguments come from developers who are using the skill for the first time. You want fewer runs without arguments, without adding extra round trips. What should you change?",
    options: [
      "When arguments are missing, let Claude infer the resource from the open file and ask the developer to confirm it before generating.",
      "Split the skill into one skill per HTTP method, so that developers only have to pass the resource name when they invoke it.",
      "Add a section to the project CLAUDE.md explaining that the skill needs a resource name and a method as its arguments.",
      "Add an argument-hint to the skill, so that the command shows the resource name and method it expects as someone types it.",
    ],
    correct: [3],
    explanation:
      "Developers leave out the arguments mainly because they do not know which ones the skill expects. An argument-hint in the skill's frontmatter shows the expected parameters while the command is being typed, so more invocations include them from the start. It does not force anyone to enter them, but it addresses the stated cause at the point of use without adding a confirmation step.",
    optionExplanations: [
      "A confirmation step prevents some wrong scaffolds, but it adds the extra round trip you want to avoid and still starts from a guess.",
      "Fewer arguments help a little, but the resource name is still easy to forget, and the team now maintains several skills.",
      "CLAUDE.md is read by Claude, not shown to developers while they type the command, so it does not tell them what to enter.",
      "An argument-hint shows the expected parameters at invocation time, which addresses why developers leave them out.",
    ],
    source: examGuideSource(
      "3.2",
      "Using argument-hint frontmatter to prompt developers for required parameters",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "argument-hint | No | Hint shown during autocomplete to indicate expected arguments. Example: [issue-number] or [filename] [format].",
      },
    ],
  },
  {
    id: "core-d3-011",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s2",
    question:
      "A ticket asks to raise the default number of HTTP retries from 3 to 5. A search shows that the constant DEFAULT_RETRIES is defined once and read in exactly one place, and an existing test checks the default value. A teammate suggests starting in plan mode, as the team does for most changes, which usually takes about ten minutes of plan review. Which approach fits this change?",
    options: [
      "Plan mode, so that Claude first explores every caller of the HTTP client and checks whether more retries could cause side effects.",
      "Ask Claude to change the constant, update the expected value in the existing test, and run the test right away without a planning round.",
      "Plan mode for the change itself, followed by an Explore subagent run that looks for other hard-coded retry values in the codebase.",
      "Ask Claude to move all retry settings into a new configuration file first, so that future changes of this kind are easier.",
    ],
    correct: [1],
    explanation:
      "Plan mode pays off for changes with many files, several valid approaches or architectural impact. Here the search has already established that the constant has one definition and one reader, and a test covers it, so a planning round would review a one-line change for ten minutes without reducing any risk. Making the change directly and confirming it with the existing test is the proportionate approach.",
    optionExplanations: [
      "Exploring every caller is unnecessary when the constant is read in exactly one place; the scope is already known.",
      "A known, contained scope with test coverage makes direct execution the efficient choice.",
      "Planning plus an extra exploration adds effort for a change whose scope has already been established.",
      "Moving all settings turns a one-line change into a refactoring with its own risks that nobody asked for.",
    ],
    source: examGuideSource(
      "3.4",
      "Selecting direct execution for well-understood changes with clear scope",
    ),
  },
  {
    id: "core-d3-012",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s2",
    question:
      'You asked Claude Code to "add webhooks for order events", and it immediately produced a working implementation. In review, the team found no retry strategy, no signature verification, no handling for receivers that are down for hours, and no rule for the order of events. The codebase contains nothing comparable. Rewriting took three days. How should you start the next feature of this kind?',
    options: [
      "Before any code is written, have Claude ask you how the feature should behave in failure and edge cases, and settle those points.",
      "Write a detailed specification yourself before starting, so that Claude receives every requirement in the very first message.",
      "Let Claude implement first as before, then ask it in a second session to review the result for missing edge cases.",
      "Start in plan mode, so that Claude explores the existing order code and designs the integration before it writes anything.",
    ],
    correct: [0],
    explanation:
      "The review findings were all design decisions that the team had not considered, so the team could not have written them into a specification. Having Claude ask questions before implementing brings up considerations such as retries, signatures, downtime and event ordering while they are still cheap to decide. Plan mode prevents rework when the answers are in the codebase, but here nothing comparable exists to explore.",
    optionExplanations: [
      "Letting Claude ask questions first surfaces design considerations the team did not anticipate, before any code is written.",
      "A specification helps, but the team cannot write down requirements it has not thought of, which was the original problem.",
      "A later review can find gaps, but only after the implementation exists, which is how three days of rework happened.",
      "Plan mode explores the codebase and designs from it, but the missing decisions were not in the code; nothing comparable exists there.",
    ],
    source: examGuideSource("3.5", "Using the interview pattern to surface design considerations"),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "When you don't know exactly what you want yet, you don't have to work it all out before you prompt. Ask Claude to interview you instead",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "Claude comes back with multiple-choice questions about the parts you haven't pinned down",
      },
    ],
  },
  {
    id: "core-d3-013",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Developers report that Claude Code follows the team's testing conventions in some sessions and ignores them in others. Comparing notes, they find that the problem appears when a session is started from inside packages/api, but not when it is started from the repository root. The root CLAUDE.md and the instruction files inside packages/api are maintained by two different people. What is the best first step?",
    options: [
      "Copy the testing conventions into every CLAUDE.md file in the repository, so that they are present no matter where a session starts.",
      "Rewrite the testing conventions with stronger wording, such as MUST and NEVER, so that Claude gives them a higher priority.",
      "Start a session in both places, run /memory in each, and compare the two lists of instruction files it reports.",
      "Ask all developers to always start their sessions from the repository root, so that the conventions are loaded consistently.",
    ],
    correct: [2],
    explanation:
      "The behavior depends on where the session starts, which suggests that different instruction files are active in the two cases. Checking with /memory in both places lists the instruction files that apply in each case, so the team can see whether a file is missing or a package file conflicts with the root conventions before changing anything. Copying, rewording or a new habit would change the setup without knowing the cause. Note: in the current Claude Code docs, /memory lists and opens memory files, and /context all lists the CLAUDE.md and rules files that loaded under Memory files; the guide uses /memory for this check.",
    optionExplanations: [
      "Copies spread one person's conventions into files another person maintains, create duplicates that drift apart, and leave the cause unknown.",
      "Stronger wording does not help if the file containing the conventions is not loaded in the first place.",
      "/memory lists the instruction files that apply in each place, which is what is needed to find the difference; /context all then confirms which of them actually loaded.",
      "A new habit works around the symptom and fails as soon as someone starts in a package directory again.",
    ],
    source: examGuideSource(
      "3.1",
      "Using the /memory command to verify which memory files are loaded",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Run /context all and check the list under Memory files to verify the CLAUDE.md and CLAUDE.local.md files that should load at launch.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Claude Code loads CLAUDE.md and CLAUDE.local.md from your current working directory and the directories above it.",
      },
    ],
  },
  {
    id: "core-d3-014",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s2",
    question:
      "Your CSV import has three bugs that all live in the shared parsing preamble: encoding detection fails for some files, the delimiter is guessed wrongly when fields contain semicolons, and headers are mapped to the wrong columns after a byte-order mark. Separately, the PDF export, which belongs to another team's module and is released on its own schedule, rounds totals wrongly. Last week you asked Claude to fix the import bugs one at a time, and each fix broke one of the others. How should you proceed?",
    options: [
      "Describe all four bugs in one detailed message, including the export rounding, so that Claude can fix everything in a single change.",
      "Describe the three import bugs together in one detailed message with example files, and handle the export rounding as a separate task.",
      "Continue fixing the import bugs one at a time, but run the full import test suite after each fix before moving on to the next one.",
      "Fix the export rounding first, then ask Claude to rewrite the whole parsing preamble from scratch without referring to the bugs.",
    ],
    correct: [1],
    explanation:
      "The three import bugs interact: they sit in the same preamble, and fixing one in isolation broke another. Describing them together, with example files, lets Claude design one consistent fix. The export rounding is independent and belongs to another team's module with its own release schedule, so it should be handled as a separate piece of work. Sequential fixing suits independent problems, not interacting ones.",
    optionExplanations: [
      "Bundling the export fix into the same change mixes another team's module and release into your import fix.",
      "Interacting bugs are fixed together in one detailed message, while the independent bug is handled separately.",
      "Tests catch the breakage sooner, but fixing interacting bugs one at a time keeps producing fixes that conflict.",
      "A rewrite without the concrete bugs loses the information needed to get the edge cases right.",
    ],
    source: examGuideSource(
      "3.5",
      "Addressing multiple interacting issues in a single detailed message when fixes interact",
    ),
  },
  {
    id: "core-d3-015",
    domain: "D3",
    scenario: "s2",
    question:
      'Your team\'s /stale-branches skill should list branches without commits in the last 90 days and write a report to reports/stale-branches.md. Last week, while "cleaning up", it ran a command that deleted three remote branches, one of which was still needed. The skill needs to read git history and write the report file, nothing else; other team workflows do need to delete branches from time to time. Which change fits best?',
    options: [
      "In the skill's frontmatter, pre-approve only read-only git commands and writing the report with allowed-tools, and block commands that change the repository with disallowed-tools.",
      "Add a sentence to the skill's instructions that it must never delete branches or run any command that changes the repository.",
      "Add context: fork to the skill's frontmatter, so that it runs in an isolated sub-agent context separate from the main session.",
      "Add a deny rule for git push --delete to the project's settings, so that this command is blocked in every session for everyone.",
    ],
    correct: [0],
    explanation:
      "The skill only needs to read history and write one file, so its tool access during execution should be limited to exactly that. Frontmatter settings apply only while this skill runs: allowed-tools pre-approves the read-only git commands and the report write, and disallowed-tools removes what could change the repository, so other workflows keep their branch deletions. An instruction not to delete is probabilistic, a forked context isolates output rather than permissions, and a project-wide deny rule blocks legitimate branch deletions elsewhere while leaving other destructive commands open. Note: the guide describes allowed-tools alone as restricting tool access; the current docs say it only pre-approves the listed tools, and disallowed-tools removes tools while a skill is active.",
    optionExplanations: [
      "Tool rules in the skill's frontmatter pre-approve what it needs and block repository changes only while it runs, without changing anything for other workflows.",
      "An instruction makes deletion less likely but does not prevent it, which matters for an irreversible action.",
      "A forked context keeps the skill's output out of the main session; it does not limit what the skill can do.",
      "A global deny rule blocks one command for every workflow, including the ones that need it, and leaves other destructive commands possible.",
    ],
    source: examGuideSource(
      "3.2",
      "Configuring allowed-tools in skill frontmatter to restrict tool access during skill execution",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Duration: in the main conversation, the grant clears when you send a message after the turn that invokes the skill ends.",
      },
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Unlisted tools: Claude can still call tools that aren't listed, under your permission settings.",
      },
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote: "Tools removed from Claude's available pool while this skill is active",
      },
    ],
  },
  {
    id: "core-d3-016",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      'Files under src/generated/ are produced by a code generator and are overwritten on every build, so manual edits get lost and confuse reviewers. The root CLAUDE.md says "Never edit files in src/generated/", yet in the last month Claude edited them in 6 of about 200 sessions. The team wants this to never happen again, Claude may still read those files, and a blocked edit should tell Claude to change the generator instead. What should you use?',
    options: [
      'A rule file in .claude/rules/ with paths: ["src/generated/**"] that repeats the instruction whenever such a file is touched.',
      "A PreToolUse hook that blocks Edit and Write calls on paths under src/generated/ and tells Claude to change the generator instead.",
      "A project skill that explains the code generator, which developers invoke whenever they work near generated code.",
      "A stronger CLAUDE.md wording with the reason for the rule and an example of changing the generator instead of its output.",
    ],
    correct: [1],
    explanation:
      "CLAUDE.md and rule files are instructions that Claude treats as context, so they make a behavior likely but cannot guarantee it, which the 6 incidents show. A PreToolUse hook runs on every tool call and can block edits to the generated folder deterministically, while reads stay allowed, and its message can point Claude to the generator. A permission deny rule for edits on that path would also block them reliably, but it cannot give that specific guidance.",
    optionExplanations: [
      "A path-scoped rule loads at the right moment, but it is still an instruction and therefore not a guarantee.",
      "A hook that blocks edits on that path enforces the rule every time and still allows reading the files.",
      "A skill depends on someone invoking it and does not stop an edit when Claude decides to make one.",
      "Better wording may lower the rate further, but the requirement is that it never happens again.",
    ],
    source: examGuideSource(
      "1.5",
      "The distinction between using hooks for deterministic guarantees versus relying on prompt instructions for probabilistic compliance",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration. To block an action regardless of what Claude decides, use a PreToolUse hook instead.",
      },
      {
        label: "Claude Code docs: Hooks guide",
        url: "https://code.claude.com/docs/en/hooks-guide.md",
        quote:
          "which gives you deterministic control: certain actions always happen rather than relying on the LLM to choose to run them",
      },
    ],
  },
  {
    id: "core-d3-017",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your root CLAUDE.md has grown to 900 lines. About 400 of them describe the release procedure: changelog rules, version bumps, tagging and rollback steps. The team releases twice a month, and only two people do it. Everyone else works on features, and feature pull requests also add changelog entries; they find that Claude sometimes mixes release conventions into ordinary changes. Where should the release procedure live?",
    options: [
      "In a .claude/rules/ file with paths for CHANGELOG.md and the version files, so that it loads when release files are edited.",
      "In a hook that runs before every commit and prints the release procedure, so that Claude sees it when it matters.",
      "In a project skill such as /release that the two release managers invoke when they actually prepare a release.",
      "In the release managers' personal ~/.claude/CLAUDE.md files, so that only the people who release ever see it.",
    ],
    correct: [2],
    explanation:
      "CLAUDE.md is always loaded, so it suits standards that apply to every task; a procedure needed twice a month only adds noise to everyone else's sessions. A project skill is invoked on demand for a specific workflow and is shared through the repository, so the release managers get the full procedure exactly when they release, and feature work no longer sees it.",
    optionExplanations: [
      "Path scoping helps, but feature work also touches the changelog, and the procedure starts long before any release file is edited.",
      "Printing the procedure before every commit adds it to ordinary work too, and a hook is meant for enforcement, not documentation.",
      "An on-demand skill fits a task-specific workflow and keeps it out of everyday sessions.",
      "Personal files are not shared through the repository, so the procedure would drift and a new release manager would lack it.",
    ],
    source: examGuideSource(
      "3.2",
      "Choosing between skills (on-demand invocation for task-specific workflows) and CLAUDE.md (always-loaded universal standards)",
    ),
  },
  {
    id: "core-d3-018",
    domain: "D3",
    objectives: ["O13"],
    scenario: "s5",
    question:
      "You are setting up Claude Code to review pull requests in CI. Requirements: the review must apply the team's review checklist, which changes often and is maintained in the repository; it must never change files or push anything; and its findings must be posted automatically as inline comments, in a fixed structure the posting script can rely on without manual fixes. Which configuration meets all three requirements?",
    options: [
      "Checklist in the project CLAUDE.md; editing and Bash tools denied for the run; -p with --output-format json and --json-schema.",
      "Checklist in the project CLAUDE.md; editing and Bash tools denied for the run; -p with --output-format json and no schema.",
      "Checklist pasted into the CI prompt; an instruction in that prompt not to change files; -p with --json-schema.",
      "Checklist in the CI runner's ~/.claude/CLAUDE.md; editing and Bash tools denied; -p with --output-format json and --json-schema.",
    ],
    correct: [0],
    explanation:
      "Each requirement maps to a mechanism. The checklist belongs in the project CLAUDE.md, which CI-invoked Claude Code loads and which is versioned with the code. Denying the editing and Bash tools for the run removes them, so the review cannot change or push anything. JSON output validated against a schema gives findings a fixed structure that the pipeline can post as inline comments; without a schema, the shape of the JSON can vary.",
    optionExplanations: [
      "Project context via CLAUDE.md, denied write tools and schema-based JSON output cover all three requirements.",
      "Everything fits except the output: JSON without a schema has no guaranteed structure for reliable inline posting.",
      "Structured output is covered, but the checklist is not maintained in the repository and a prompt instruction does not guarantee read-only behavior.",
      "Read-only and structured output are covered, but a runner's user-level file is not maintained in the repository with the code.",
    ],
    source: examGuideSource(
      "3.6",
      "CLAUDE.md as the mechanism for providing project context (testing standards, fixture conventions, review criteria) to CI-invoked Claude Code",
    ),
    docs: [
      {
        label: "Claude Code docs: Headless mode",
        url: "https://code.claude.com/docs/en/headless.md",
        quote:
          "To get output conforming to a specific schema, use --output-format json with --json-schema and a JSON Schema definition.",
      },
      {
        label: "Claude Code docs: Permissions",
        url: "https://code.claude.com/docs/en/permissions.md",
        quote:
          "A bare tool name like Bash removes the tool from Claude's context entirely, so Claude never sees it.",
      },
    ],
  },
  {
    id: "core-d3-019",
    domain: "D3",
    objectives: ["O11"],
    scenario: "s5",
    question:
      'A nightly CI job runs claude -p "Fix all lint warnings" with --dangerously-skip-permissions. Last week one run took nine hours, made about 1,400 tool calls, cost $310, and also edited files outside the src/ folder. The job must stay unattended, must stop once a set budget is reached, and may only edit files under src/. Which configuration fits best?',
    options: [
      "Keep -p, allow edits only under src/ through permission rules instead of skipping them, and add --max-turns and --max-budget-usd.",
      "Keep the current flags, but wrap the whole job in a 60-minute CI timeout that stops the process as soon as the time is up.",
      "Keep -p, but run the job in plan mode instead, so that Claude cannot change any files outside src/ during the night.",
      "Keep -p and --dangerously-skip-permissions, and add --max-turns 30 so that every run ends after a bounded number of turns.",
    ],
    correct: [0],
    explanation:
      "Each requirement needs its own mechanism. -p keeps the run non-interactive; permission rules instead of skipping all checks restrict edits to src/; and --max-turns and --max-budget-usd stop the run when it reaches a set number of turns or an estimated spend, so a runaway night ends predictably (the docs note the cost check uses a client-side estimate). A timeout or a turn limit alone leaves permissions wide open and only limits the damage roughly.",
    optionExplanations: [
      "Scoped permissions plus turn and budget limits keep the job unattended, bounded and inside src/.",
      "A timeout stops the process abruptly, possibly mid-edit, and edits outside src/ are still allowed until then.",
      "In a non-interactive run plan mode keeps blocking edits, so the lint warnings would never be fixed.",
      "A turn limit bounds the run, but skipped permissions still allow edits outside src/, and spend is not capped directly.",
    ],
    source: examGuideSource(
      "3.6",
      "The -p (or --print) flag for running Claude Code in non-interactive mode in automated pipelines",
    ),
    docs: [
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote: "Limit the number of agentic turns (print mode only). No limit by default.",
      },
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote:
          "Stop the run once estimated spend on API calls reaches this amount (print mode only).",
      },
    ],
  },
  {
    id: "core-d3-020",
    domain: "D3",
    objectives: ["O14"],
    scenario: "s2",
    question:
      "Your team's /summarize-decisions skill should list the design decisions made so far in the current conversation, for the meeting notes. To keep its output tidy, someone added context: fork to the skill's frontmatter. Since then, its summaries are generic (\"The team discussed architecture options\") and miss every concrete decision from the session. What should you change?",
    options: [
      "Keep context: fork, but extend the skill's instructions with a detailed list of which kinds of decisions to look for and how to format them.",
      "Remove context: fork, so that the skill runs where the conversation's history is available, since that history is its input.",
      "Add allowed-tools: Read to the skill, so that the forked context can read the project files in which the decisions are documented.",
      "Keep context: fork and switch the skill to a more capable model, so that it reconstructs the decisions more accurately.",
    ],
    correct: [1],
    explanation:
      "context: fork runs a skill in an isolated subagent that does not see the conversation history. That is useful for verbose work whose input is self-contained, but this skill's whole input is the conversation, so the forked run has nothing to summarize and produces generic text. Removing the option lets the skill run with the history it needs. Better instructions or a stronger model cannot recover information the forked context never receives.",
    optionExplanations: [
      "More detailed instructions do not give the forked context access to the decisions it is supposed to summarize.",
      "Without the fork, the skill sees the conversation history, which is exactly the input it needs.",
      "The decisions were made in the conversation, not written to project files, so reading files does not recover them.",
      "No model can reconstruct a conversation it cannot see.",
    ],
    source: examGuideSource(
      "3.2",
      "The context: fork frontmatter option for running skills in an isolated sub-agent context",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "The subagent doesn't see your conversation history, so the skill's instructions have to stand on their own.",
      },
    ],
  },
  {
    id: "core-d3-021",
    domain: "D3",
    objectives: ["O15"],
    scenario: "s5",
    question:
      "Claude Code generates unit tests in CI, and coverage rose from 61% to 84% within a month. Yet a bug in the discount calculation reached production, and reviewers note that most new tests assert getters, check that mocked functions were called, or repeat the implementation's logic. The team's notion of a valuable test exists only in the heads of two senior engineers, and CI time and token cost per run must not grow. What is the most effective change?",
    options: [
      "Raise the coverage target in CI from 84% to 90%, so that Claude has to write tests for the remaining untested code paths as well.",
      "Generate twice as many tests per change, and let the pipeline keep only those tests that fail when the code under test is mutated.",
      "Have a second, independent Claude instance review each generated test and reject the ones it judges to be of low value.",
      "Write down in the project CLAUDE.md what makes a test valuable for this team, with examples of good and trivial tests and the available fixtures.",
    ],
    correct: [3],
    explanation:
      "The generator does not know what this team considers a valuable test, so it optimizes for what is easy to measure. Documenting the criteria in CLAUDE.md, such as testing behavior and edge cases instead of getters and mocks, with examples and the available fixtures, gives every CI run that project context. A higher coverage target rewards exactly the trivial tests the reviewers complain about.",
    optionExplanations: [
      "A higher target pushes for more of the same trivial tests, since they raise coverage most cheaply.",
      "Mutation-based filtering can drop weak tests, but generating twice as many tests breaks the limit on CI time and cost.",
      "An independent reviewer without the criteria has the same unclear notion of value as the generator.",
      "Documented criteria with examples give test generation the project context it is missing.",
    ],
    source: examGuideSource(
      "3.6",
      "Documenting testing standards, valuable test criteria, and available fixtures in CLAUDE.md to improve test generation quality and reduce low-value test output",
    ),
  },
  {
    id: "core-d3-022",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your monorepo has 12 services, each with its own migrations folder of SQL files. The migration conventions, about 150 lines, sit in the root CLAUDE.md, so every session loads them, although most developers touch migrations only a few times a month. New services are added every few weeks, and nobody wants to remember to copy convention files when that happens. Where should the conventions live?",
    options: [
      "In a CLAUDE.md inside each service's migrations folder, so that the conventions load only when someone works on migrations.",
      "In a project skill that developers invoke whenever they are about to write or change a migration in any of the services.",
      'In a .claude/rules/ file with paths: ["**/migrations/*.sql"], so that they load whenever a migration file is being edited.',
      "In the root CLAUDE.md as before, but shortened to the 20 most important lines so that it costs less context in every session.",
    ],
    correct: [2],
    explanation:
      "The conventions are needed only when migration files are edited, and those files are spread across many directories that keep growing. A path-scoped rule with a glob pattern loads exactly when a matching file is touched, wherever it lives, so everyday sessions no longer carry the conventions and new services are covered automatically. Directory files would have to be copied for every new service.",
    optionExplanations: [
      "Directory files load at the right time, but each new service needs another copy, which is what the team wants to avoid.",
      "A skill depends on developers remembering to invoke it, so the conventions are not applied automatically.",
      "A glob-scoped rule loads only for matching files in any service, including future ones.",
      "A shorter section still loads in every session and loses most of the conventions.",
    ],
    source: examGuideSource(
      "3.3",
      "How path-scoped rules load only when editing matching files, reducing irrelevant context and token usage",
    ),
  },
  {
    id: "core-d3-023",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "To reduce context, a teammate moved 600 lines of conventions for specific file types, such as Kafka consumer classes and Flyway migration scripts spread across 20 modules, out of the root CLAUDE.md into separate files under docs/conventions/. CLAUDE.md now imports each file with an @ reference. A week later, the context used at session start is the same as before. The conventions must still apply automatically whenever matching files are worked on. What should you do instead?",
    options: [
      "Keep the imports, but move the @ references to the end of CLAUDE.md, so that the convention files are read only after the general instructions.",
      "Keep the imports, but cut each convention file to at most 30 lines, so that the context used at session start stays small.",
      "Move each file into .claude/rules/ with a paths pattern for its file type, such as **/*Consumer.java, and remove the imports from CLAUDE.md.",
      "Replace the imports with a sentence telling Claude to read the matching file in docs/conventions/ before it edits a file of that type.",
    ],
    correct: [2],
    explanation:
      "Imported files are loaded together with the CLAUDE.md that references them, so splitting the text into imports changes the layout but not the context cost. Rule files with a paths pattern by file type load only when Claude works on a matching file, wherever it sits, which cuts the startup context and keeps the conventions automatic. Shortening the files drops conventions the team needs, and an instruction to read a file may simply be skipped.",
    optionExplanations: [
      "The position of an import does not matter; the imported files still load at session start.",
      "Shorter files cost less but still load in every session, and cutting them loses conventions.",
      "Path-scoped rules by file type load only for matching files across all modules and remove the startup cost.",
      "An instruction to read a file is followed only probabilistically, so the conventions may be missed.",
    ],
    source: examGuideSource(
      "3.3",
      "Using glob patterns in path-specific rules to apply conventions to files by type regardless of directory location (e.g., **/*.test.tsx for all test files)",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Imported files are expanded and loaded into context alongside the CLAUDE.md that references them.",
      },
    ],
  },
  {
    id: "core-d3-024",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "You created .claude/rules/auth.md with conventions for the files under auth/. Claude now loads these conventions in every session, even when only documentation is edited. What is missing?",
    options: [
      "A paths field in the file's frontmatter that matches auth/**/*.",
      "A reference to the rule file from the project's root CLAUDE.md.",
      "A CLAUDE.md file inside auth/ that points to the rule file.",
      "Moving the file to ~/.claude/rules/ so that it loads per user.",
    ],
    correct: [0],
    explanation:
      "Rule files load at startup for every session unless their frontmatter limits them with a paths pattern. Adding paths that match the auth files makes the rule load only when Claude works on those files. A reference from CLAUDE.md or a pointer file changes nothing about when the rule loads, and a user-level rule still loads in every session of that user.",
    optionExplanations: [
      "A paths pattern turns the always-loaded rule into one that loads only for matching files.",
      "A reference from CLAUDE.md does not make the rule conditional.",
      "A pointer file in auth/ does not stop the rule itself from loading at startup.",
      "A user-level rule without paths also loads in every session.",
    ],
    source: examGuideSource(
      "3.3",
      ".claude/rules/ files with YAML frontmatter paths fields containing glob patterns for conditional rule activation",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Rules without `paths` frontmatter are loaded at launch with the same priority as `.claude/CLAUDE.md`.",
      },
    ],
  },
  {
    id: "core-d3-025",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s2",
    question:
      "Your team's backlog has five tickets. Which two should Claude Code start in plan mode rather than with direct execution? (Select 2)",
    options: [
      "Change the date format in 60 test fixture files from DD.MM.YYYY to ISO 8601, using a replacement rule the team has already agreed on.",
      "Move user sessions from process memory to shared storage so the app can run on several instances; a central cache and signed client tokens are both under discussion.",
      "Rename the misspelled private helper calcualte_tax to calculate_tax in the three places where it is used within one module.",
      "Add an audit trail for every write to customer data, which could live in the ORM layer, in database triggers or in an event log.",
      "Raise the log level of the payment client from INFO to DEBUG in its configuration file for the next two weeks.",
    ],
    correct: [1, 3],
    explanation:
      "Plan mode pays off when the task has several valid approaches with architectural consequences, because exploring and agreeing on a design first prevents costly rework. The session storage change and the audit trail both involve such a choice, each with different infrastructure and data implications. The fixture update touches many files but follows one clear rule, and the rename and log level change are small and well scoped, so direct execution fits them.",
    optionExplanations: [
      "Many files, but one mechanical rule and no design choice, so direct execution fits.",
      "Two architectures with different infrastructure needs make this a planning task.",
      "A rename within one module is small and well scoped.",
      "Three possible places with different trade-offs call for exploration and a design decision first.",
      "A one-line configuration change needs no plan.",
    ],
    source: examGuideSource(
      "3.4",
      "Selecting plan mode for tasks with architectural implications (e.g., microservice restructuring, library migrations affecting 45+ files, choosing between integration approaches with different infrastructure requirements)",
    ),
    docs: [
      {
        label: "Claude Code docs: Common workflows",
        url: "https://code.claude.com/docs/en/common-workflows.md",
        quote: "Claude reads files and proposes a plan before starting the work.",
      },
    ],
  },
  {
    id: "core-d3-026",
    domain: "D3",
    objectives: ["O20"],
    scenario: "s4",
    question:
      "A three-phase task removes the deprecated config key legacy_timeout: find every place it is read, decide on a replacement, then implement it. In earlier sessions, the search phase put several thousand lines of matches into the conversation, and by implementation the context was nearly full. After a /compact last week, decisions from the design discussion survived only as one vague line. Every usage must be found, implementation needs the exact list of locations, and the workflow must not rely on a manual step. How should you run the search phase?",
    options: [
      "Limit each search command to the first 50 matches, so that the output added to the conversation stays small enough for later phases.",
      "Run /compact right after the search phase, so that the long search output is summarized before the design discussion starts.",
      "Start a fresh session for the implementation and paste the complete search output and the design decisions into its first message.",
      "Delegate the search to the Explore subagent, which works in its own context and returns every location, grouped by usage pattern.",
    ],
    correct: [3],
    explanation:
      "Verbose discovery output is useful only once, but it stays in the main conversation and crowds out what later phases need. The Explore subagent runs the search in its own context and hands back the locations grouped by pattern instead of raw matches, so the main conversation keeps room for the design and implementation. Truncating the search breaks the requirement to find every usage, and /compact is a manual step whose summary has already shown that it can blur exact details.",
    optionExplanations: [
      "Cutting the output at 50 matches can miss usages, which the task does not allow.",
      "/compact is a manual step, and its summary can blur the exact list of locations the implementation needs.",
      "Pasting the full output into a new session brings the same verbose content back into context.",
      "An Explore subagent isolates the verbose search and returns a compact, complete list of locations.",
    ],
    source: examGuideSource(
      "3.4",
      "Using the Explore subagent for verbose discovery phases to prevent context window exhaustion during multi-phase tasks",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "This keeps exploration results out of your main conversation context.",
      },
    ],
  },
  {
    id: "core-d3-027",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s2",
    question:
      'You ask Claude Code to implement a rate limiter for your public API: 100 requests per minute per key, bursts of up to 20, and at most 2 ms added per request. Over three rounds you described the problems in prose, such as "bursts still feel off" and "seems slow under load", and each round fixed one problem while breaking another. You want every round checked automatically against all three requirements, without relying on how precisely you describe each problem. What should you do next?',
    options: [
      "Collect every problem found so far in one detailed message, so that Claude can consider all of them together in the next round.",
      "Ask Claude to interview you about the rate limiter's requirements before it writes the next version of the implementation.",
      "Have Claude first write tests for the rate, the bursts, boundary cases and the 2 ms budget, then give it the failing test output each round.",
      "Switch to plan mode and have Claude write a detailed design document for the rate limiter before it changes any more code.",
    ],
    correct: [2],
    explanation:
      "The requirements are already clear, but vague prose feedback gives Claude nothing precise to aim at and no way to notice when a fix breaks something else. A test suite that covers the limit, the bursts, boundary cases and the latency budget turns every round into a measurable step, and the failing tests tell Claude exactly what is still wrong. A combined message is still prose, and an interview or a design document does not verify the code.",
    optionExplanations: [
      "One message helps with interacting problems, but it still depends on your description, and nothing checks the requirements automatically.",
      "An interview surfaces open design questions, but here the requirements are already known.",
      "Tests written first, with their failures fed back each round, give precise feedback and catch regressions.",
      "A design document adds planning, but nothing checks whether the implementation meets the requirements.",
    ],
    source: examGuideSource(
      "3.5",
      "Writing test suites covering expected behavior, edge cases, and performance requirements before implementation, then iterating by sharing test failures",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote: "Give Claude something it can run that comes back pass or fail.",
      },
    ],
  },
  {
    id: "core-d3-028",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your root CLAUDE.md has grown to 1,100 lines maintained by four teams: accessibility, observability, data privacy and release management. Every instruction in it applies to all work in the repository. Merge conflicts in the file occur several times a week, and nobody knows who owns which section. The teams want to own their instructions in separate files and to add new topics later without editing any shared file. What should you do?",
    options: [
      "Give each team its own instruction file inside .claude/rules/ without a paths field, so that every one of them loads in every session.",
      "Move each team's section into its own file and import all of these files from the root CLAUDE.md with @ references, one per line.",
      "Move each team's section into a CLAUDE.md in the directory where most of that team's code and configuration lives.",
      "Have each team keep its instructions in its members' ~/.claude/CLAUDE.md files, so that the shared file shrinks for good.",
    ],
    correct: [0],
    explanation:
      "Topic files in .claude/rules/ are discovered automatically, and without a paths field they load in every session, just like the old CLAUDE.md content. Each team owns its file, and a new topic is a new file rather than an edit to a shared one. Imports work too, but every new topic means editing the shared CLAUDE.md again. Directory files would hide instructions that apply everywhere, and user-level files are not shared with the team.",
    optionExplanations: [
      "Separate rule files keep the content loaded everywhere, give each team its own file and need no shared edits for new topics.",
      "Imports split the content, but each new topic still requires an edit to the shared CLAUDE.md.",
      "Directory files load only for work in that directory, but these instructions apply to the whole repository.",
      "User-level files are personal and not shared through the repository.",
    ],
    source: examGuideSource(
      "3.1",
      "Splitting large CLAUDE.md files into focused topic-specific files in .claude/rules/ (e.g., testing.md, api-conventions.md, deployment.md)",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Rules without [`paths` frontmatter](#path-specific-rules) are loaded at launch with the same priority as `.claude/CLAUDE.md`.",
      },
    ],
  },
  {
    id: "core-d3-029",
    domain: "D3",
    objectives: ["O13"],
    scenario: "s5",
    question:
      'Your review standards live in .claude/rules/review.md with paths: ["src/**/*"], and developers who review locally get findings that follow them. The CI review runs claude -p "Review the changes in this pull request" from the repository root, and its findings ignore the standards in most runs. The CI trace shows Claude reading the pull request through git diff and commenting on it without opening any file under src/. The standards must apply to every review. What should you change?',
    options: [
      "Move the review standards into the project CLAUDE.md, or remove the paths field from the rule, so that they load at the start of every session.",
      'Widen the rule\'s pattern to paths: ["**/*"], so that the review standards match every file in the repository, not just those under src/.',
      "Paste the review standards into the CI job's prompt, so that the review receives them directly with every pull request.",
      "Tell the CI review to open every changed file with Read before commenting, so that the path-scoped rule is triggered for each file under src/.",
    ],
    correct: [0],
    explanation:
      "A path-scoped rule loads only when Claude works with a matching file, and a review that reads only the diff never does, so the standards stay unloaded. Standards that must apply to every review belong in configuration that loads unconditionally, such as the project CLAUDE.md or a rule without paths. A wider pattern still depends on a file being opened, a pasted copy drifts from the repository version, and an instruction to open files first only makes loading likely, not certain.",
    optionExplanations: [
      "Unconditional project configuration loads the standards in every session, local or CI.",
      "Any pattern still loads only when a matching file is opened, which the diff-based review does not do.",
      "A pasted copy has to be kept in sync with the repository by hand.",
      "An instruction to open files makes loading probable, but the review can still skip it.",
    ],
    source: examGuideSource(
      "3.3",
      "How path-scoped rules load only when editing matching files, reducing irrelevant context and token usage",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "A path-scoped rule loads when Claude uses the Read, Write, or Edit tool on a matching file.",
      },
    ],
  },
  {
    id: "core-d3-030",
    domain: "D3",
    objectives: ["O11"],
    scenario: "s5",
    question:
      'A nightly CI job runs claude -p "Update the test snapshots after the dependency bump and run npm test". It finishes in 40 seconds with exit code 0, but no file changes; the output ends with "I couldn\'t edit the snapshot files because permission was denied." The job must update files only under tests/__snapshots__/, may run npm test, and must not do anything else. How should you change the invocation?',
    options: [
      "Add --dangerously-skip-permissions, so that the job can edit the snapshots and run the tests without any permission check.",
      "Pre-approve edits under tests/__snapshots__/ and the npm test command with --allowedTools, so that only these calls run without approval.",
      "Add --permission-mode acceptEdits, so that Claude Code accepts file edits automatically while everything else keeps its normal checks.",
      "Remove -p, so that Claude Code can ask for permission when it needs to edit a file, and let the job wait for the answer.",
    ],
    correct: [1],
    explanation:
      "In print mode, a call that needs approval is denied when nothing approves it, so the job ran but could not edit. Pre-approving exactly the edits and the command the job needs lets it work unattended and keeps everything else denied. Skipping all checks removes every restriction, acceptEdits allows edits anywhere in the working directory and still leaves npm test unapproved, and without -p the job waits for input that never comes.",
    optionExplanations: [
      "Skipping permissions makes every action possible, which the job must not allow.",
      "Scoped pre-approval allows exactly the needed edits and command while other calls stay denied.",
      "acceptEdits allows edits outside the snapshot folder and does not approve npm test.",
      "Without -p the job waits for an answer that no one in CI will give.",
    ],
    source: examGuideSource(
      "3.6",
      "Running Claude Code in CI with the -p flag to prevent interactive input hangs",
    ),
    docs: [
      {
        label: "Claude Code docs: Headless mode",
        url: "https://code.claude.com/docs/en/headless.md",
        quote: "a call that needs approval is denied unless something approves it",
      },
    ],
  },
  {
    id: "core-d3-031",
    domain: "D3",
    objectives: ["O14"],
    scenario: "s2",
    question:
      'Your /security-audit skill tells Claude to act as a strict auditor: treat every input as hostile and flag anything that might be exploitable. Developers run it in the middle of a session and then continue normal work. Afterwards, Claude rejects ordinary changes as "potentially exploitable" and adds defensive checks to every later edit for the rest of the session. The audit needs only the files named in its arguments, and developers need the decisions made earlier in the session afterwards. What should you change?',
    options: [
      "Add an instruction at the end of the skill telling Claude to return to its normal behavior once the audit report is complete.",
      "Ask developers to run /clear after every audit, so that the rest of the session starts again from an empty conversation.",
      "Add context: fork to the skill's frontmatter, so that the audit runs in an isolated subagent and only its report comes back.",
      "Move the auditor instructions into the project CLAUDE.md under a security heading, so that Claude applies them consistently.",
    ],
    correct: [2],
    explanation:
      "The auditor instructions stay in the main conversation after the skill runs, so they keep shaping later work. Running the skill in a forked subagent context keeps its instructions and intermediate reasoning out of the main session, and only the report returns. A closing instruction may or may not undo the persona, /clear throws away the session's useful context, and CLAUDE.md would make the strict persona permanent.",
    optionExplanations: [
      "A closing instruction relies on the model to drop a persona that is still in its context.",
      "/clear removes the auditor persona but also everything else the session had built up.",
      "A forked context isolates the auditor persona, and only the findings reach the main session.",
      "CLAUDE.md would apply the strict auditor behavior to every session.",
    ],
    source: examGuideSource(
      "3.2",
      "The context: fork frontmatter option for running skills in an isolated sub-agent context, preventing skill outputs from polluting the main conversation",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote: "Set to `fork` to run in a forked subagent context.",
      },
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote: "Once a skill loads, its content stays in context across turns",
      },
    ],
  },
  {
    id: "core-d3-032",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your team collects five requirements for its Claude Code setup. Which two can only be met reliably with hooks, rather than with CLAUDE.md, .claude/rules/, skills or permission rules? (Select 2)",
    options: [
      "Append every shell command Claude runs, with a timestamp, to an audit log file.",
      "Follow the team's naming conventions in every session, whatever file is being worked on.",
      "Load the Terraform conventions only while Claude works on .tf files.",
      "Reject any edit that adds a TODO comment without a ticket number in it.",
      "Offer a release checklist that the two release managers call up a few times a month.",
    ],
    correct: [0, 3],
    explanation:
      "Hooks run code at fixed points, so an action happens every time instead of depending on Claude remembering it. Logging every shell command and checking the content of each edit for TODOs without ticket numbers both need that guarantee, and a permission rule can allow or deny a tool or path but cannot inspect what an edit adds. Conventions for all sessions belong in CLAUDE.md, conventions for one file type in a path-scoped rule, and an on-demand checklist in a skill.",
    optionExplanations: [
      "A hook on each shell command writes the log entry every time, without relying on Claude to do it.",
      "Conventions that apply everywhere belong in CLAUDE.md.",
      "File-type conventions belong in a path-scoped rule.",
      "Only a hook can inspect each edit's content and block it deterministically.",
      "An occasional, on-demand procedure fits a skill.",
    ],
    source: examGuideSource(
      "1.5",
      "The distinction between using hooks for deterministic guarantees versus relying on prompt instructions for probabilistic compliance",
    ),
    docs: [
      {
        label: "Claude Code docs: Hooks guide",
        url: "https://code.claude.com/docs/en/hooks-guide.md",
        quote: "certain actions always happen rather than relying on the LLM to choose to run them",
      },
    ],
  },
  {
    id: "core-d3-033",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your team is trimming its 1,000-line root CLAUDE.md, and each section must move to the mechanism that fits it best. Which two sections should become project skills? (Select 2)",
    options: [
      "Naming and error-handling conventions that apply to every file in the repository.",
      "The steps for adding a new payment provider integration, which the team needs about twice a year.",
      "Conventions for Storybook story files, which are spread across all feature folders.",
      "A checklist for writing a new database migration, used when someone creates one.",
      "One developer's reminder that Claude should explain code to them in German.",
    ],
    correct: [1, 3],
    explanation:
      "Skills hold task-specific procedures that are loaded when someone needs them, so the payment-provider steps and the migration checklist fit. Conventions that apply everywhere stay in CLAUDE.md, conventions for story files spread across the repository belong in a path-scoped rule, and one developer's personal preference belongs in their user-level CLAUDE.md.",
    optionExplanations: [
      "Conventions for every file belong in CLAUDE.md.",
      "A rare, task-specific procedure fits a skill invoked when needed.",
      "Conventions for one file type spread across folders fit a path-scoped rule.",
      "A checklist used only when creating a migration fits an on-demand skill.",
      "A personal preference belongs in that developer's user-level CLAUDE.md.",
    ],
    source: examGuideSource(
      "3.2",
      "Choosing between skills (on-demand invocation for task-specific workflows) and CLAUDE.md (always-loaded universal standards)",
    ),
  },
  {
    id: "core-d3-034",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s2",
    question:
      "You are working through several problems with Claude Code. For which two should you describe all the issues together in one detailed message, rather than fixing them one at a time? (Select 2)",
    options: [
      "A typo in an error message in the billing module, and an outdated link in the README file.",
      "Three bugs in the shared date-range filter, whose fixes all change how range boundaries are handled.",
      "A caching layer for an unfamiliar external API, where you have not yet decided on expiry rules.",
      "A data model change that requires matching changes to the API responses and to the database migration.",
      "A failing unit test whose stack trace points to one missing null check.",
    ],
    correct: [1, 3],
    explanation:
      "Issues belong in one message when their fixes interact, so that Claude can design one consistent change instead of undoing earlier fixes. Filter bugs that all touch boundary handling, and a model change that ripples into the API and the migration, both interact. Unrelated small fixes and a clear single bug are faster one at a time, and an unfamiliar design with open decisions calls for Claude to ask questions first.",
    optionExplanations: [
      "Two unrelated small fixes do not interact and can be handled separately.",
      "Fixes that all change boundary handling interact and should be designed together.",
      "Open design decisions in an unfamiliar area call for an interview first.",
      "The model, API and migration changes depend on each other and belong together.",
      "A single clear bug needs no bundled description.",
    ],
    source: examGuideSource(
      "3.5",
      "Addressing multiple interacting issues in a single detailed message when fixes interact, versus sequential iteration for independent issues",
    ),
  },
  {
    id: "core-d3-035",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "A new developer asks which instruction files Claude Code loads for everyone on the team, in every session, regardless of which files they work on. Which two of these files does that apply to? (Select 2)",
    options: [
      "The tech lead's ~/.claude/CLAUDE.md, which contains the team's review standards.",
      "The CLAUDE.md file at the root of the repository.",
      "A .claude/rules/security.md file in the repository without a paths field in its frontmatter.",
      'A .claude/rules/ios.md file in the repository with paths: ["mobile/**/*.swift"].',
      "A CLAUDE.md file in packages/api/ that holds the API team's conventions.",
    ],
    correct: [1, 2],
    explanation:
      "Project-level instructions in the repository load for everyone at the start of each session: the root CLAUDE.md, and rule files without a paths field. A user-level file applies only to its owner, a rule with a paths pattern loads only when matching files are worked on, and a subdirectory CLAUDE.md loads only when Claude works in that directory.",
    optionExplanations: [
      "A user-level file applies only to the person whose home directory it is in.",
      "The root CLAUDE.md is project-level and loads for everyone.",
      "A rule without paths loads at launch for every session.",
      "A rule with paths loads only for matching files.",
      "A subdirectory CLAUDE.md loads only when Claude works in that directory.",
    ],
    source: examGuideSource(
      "3.1",
      "The CLAUDE.md configuration hierarchy: user-level (~/.claude/CLAUDE.md), project-level (.claude/CLAUDE.md or root CLAUDE.md), and directory-level (subdirectory CLAUDE.md files)",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Rules without [`paths` frontmatter](#path-specific-rules) are loaded at launch with the same priority as `.claude/CLAUDE.md`.",
      },
    ],
  },
  {
    id: "core-d3-036",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s2",
    question:
      "You must add idempotency keys to the checkout service, which nobody on your current team has worked in. You don't yet know which calls are retried or where orders are written. Team policy for this service: no change may be made until a senior engineer has approved a written approach. Last month, a prompt that said \"investigate only, don't edit yet\" still led to edits in four files. How should you start?",
    options: [
      "Delegate the investigation to the Explore subagent, then let the main session add the keys wherever the subagent's summary says they are needed.",
      'Use direct execution with a stronger line at the top of the prompt, such as "IMPORTANT: do not modify any file", so that Claude only reads code.',
      "Work in plan mode, so that Claude reads the service and writes up where keys are needed and why, and approve once the senior engineer agrees.",
      "Let Claude add the keys in direct execution on a separate branch, so that the senior engineer can approve working code instead of a written approach.",
    ],
    correct: [2],
    explanation:
      "Plan mode is meant for exploring unfamiliar code and designing an approach before anything changes, and the policy demands exactly that order. Last month's prompt shows that \"don't edit\" in a prompt is only a request. The Explore subagent keeps search output out of the main context, but nothing stops the main session from editing before anyone approves. Note: the current docs say plan mode blocks edits through Claude's file tools until you approve, while a shell command run during planning can still change files.",
    optionExplanations: [
      "Explore isolates the discovery output, but the main session then edits without an approved approach, which breaks the policy.",
      "A prompt instruction is followed most of the time, not every time; the same kind of instruction already failed last month.",
      "Plan mode lets Claude explore and propose before changing anything, so the senior engineer can approve the approach first.",
      "Editing before approval breaks the policy, and if the engineer rejects the approach, the work has to be redone.",
    ],
    source: examGuideSource(
      "3.4",
      "Plan mode enables safe codebase exploration and design before committing to changes, preventing costly rework",
    ),
    docs: [
      {
        label: "Claude Code docs: Permission modes",
        url: "https://code.claude.com/docs/en/permission-modes.md",
        quote:
          "Edits through Claude's file tools are usually blocked until you approve the edit or the plan, but a shell command that runs during planning can change your files.",
      },
    ],
  },
  {
    id: "core-d3-037",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "In your monorepo, only the code under services/payments/ must use the Money type instead of floats and log through the audited logger. The payments team owns that directory through CODEOWNERS and wants to change these instructions without review by the platform team, which owns the root CLAUDE.md and the root .claude/ directory. Sessions working in other services should not carry these instructions. Where should the payments conventions live?",
    options: [
      "In a CLAUDE.md placed in services/payments/, which the payments team owns and which Claude picks up once it works on payments code.",
      "In a payments.md under the root .claude/rules/ that matches services/payments/**/*, so that the conventions load only while Claude works on payments code.",
      'In a section of the root CLAUDE.md headed "Only for services/payments/", so that Claude applies it whenever it works on payments code.',
      "In each payments developer's ~/.claude/CLAUDE.md, so that the payments team can change the conventions without review by any other team.",
    ],
    correct: [0],
    explanation:
      "The guide's hierarchy has a directory level: a CLAUDE.md in a subdirectory carries instructions for that part of the codebase. Here it meets all three constraints: the file sits in the directory the payments team owns, it is shared through the repository, and it stays out of sessions in other services. A path-scoped rule would load at the right time too, but it lives under the root .claude/, where every change needs the platform team's review.",
    optionExplanations: [
      "A directory-level CLAUDE.md is shared through version control, owned by whoever owns the directory, and loads when Claude works with files there.",
      "The rule would load at the right time, but it lives under the root .claude/, so every change needs the platform team's review.",
      "The root CLAUDE.md loads in every session and is owned by the platform team, so it fails two of the constraints.",
      "User-level files are not shared through version control, so other developers and automated runs working on payments code miss the conventions.",
    ],
    source: examGuideSource("3.1", "directory-level (subdirectory CLAUDE.md files)"),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Claude also discovers `CLAUDE.md` and `CLAUDE.local.md` files in subdirectories under your current working directory.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Instead of loading them at launch, Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory.",
      },
    ],
  },
  {
    id: "core-d3-038",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      'Your .claude/rules/migrations.md has paths: ["**/*.sql"] and tells Claude to wrap every change in a transaction and add a rollback section. Since it was added, pull requests show rollback sections in read-only reports under analytics/queries/ and in seed scripts under db/seeds/, and reviewers ask why reports now open transactions. All migrations live in db/migrations/ and its subfolders. What should you change?',
    options: [
      "Add a sentence to the rule saying that it applies to migrations only, so that Claude ignores it whenever the file it edits is a report or a seed script.",
      "Move the rule into a CLAUDE.md in the db/ directory, so that it loads only when Claude works on database files instead of on every SQL file.",
      'Change the pattern to "db/migrations/*.sql", so that the rule matches only the migration files that sit directly in the migrations folder.',
      'Change the pattern to "db/migrations/**/*.sql", so that the rule loads for every migration, subfolders included, but not for reports or seeds.',
    ],
    correct: [3],
    explanation:
      "A path-scoped rule loads whenever Claude reads or edits a file that matches its pattern. **/*.sql matches every SQL file, so the migration conventions reach reports and seeds as well, and Claude applies them there. Narrowing the pattern to db/migrations/**/*.sql keeps the rule automatic for every migration, nested ones included, and out of all other SQL work. A sentence in the rule would still load it everywhere and leave the decision to Claude.",
    optionExplanations: [
      "The rule would still load for every SQL file, and whether Claude applies it is left to its judgment each time, which is what already fails.",
      "db/seeds/ sits inside db/, so seed scripts would still receive the migration conventions.",
      "A single * stays in one directory, so migrations in the subfolders of db/migrations/ would no longer get the conventions.",
      "The pattern matches all migrations at any depth below db/migrations/ and nothing else, so reports and seeds stop receiving the rule.",
    ],
    source: examGuideSource(
      "3.3",
      ".claude/rules/ files with YAML frontmatter paths fields containing glob patterns for conditional rule activation",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "A path-scoped rule loads when Claude uses the Read, Write, or Edit tool on a matching file.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Use glob patterns in the paths field to match files by extension, directory, or any combination:",
      },
    ],
  },
  {
    id: "core-d3-039",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s6",
    question:
      'You are using Claude Code to build the date parser of your invoice extraction system. Ordinary dates come out right, but three inputs keep failing: "Q3 2025" becomes 2025-03-01, "12–14 March 2025" yields a single date, and "03/04/2025" from UK suppliers becomes 4 March. You know the exact output each should produce. Your last two messages described the problems in prose, and after each round the same inputs still failed. What should you do next?',
    options: [
      "Describe the three rules in more detail in one message, such as how quarters map to dates and which suppliers write the day first.",
      "Have Claude add the three inputs with their required results to the parser's tests, then send it the failing test output after each change.",
      "Ask Claude to interview you about date formats before it changes the parser again, so that it surfaces considerations you have not anticipated.",
      "Paste two or three correctly parsed ordinary dates as examples, so that Claude sees the exact output format that the downstream pipeline expects.",
    ],
    correct: [1],
    explanation:
      "When specific edge cases keep failing, the most precise feedback is the input itself together with the exact output you expect. As test cases, they also make every round checkable: Claude runs them, reads which ones still fail and fixes those. More prose has already failed twice. Examples of ordinary dates show the output format, which is already correct, but say nothing about quarters, ranges or day-first dates.",
    optionExplanations: [
      "Prose has already been tried twice; more of it leaves the same room for interpretation as before.",
      "Concrete inputs with expected outputs pin down each edge case, and as tests they show after every round which cases still fail.",
      "The interview pattern surfaces considerations you have not thought of; here you already know the exact outputs you expect.",
      "Examples of ordinary dates show a format Claude already gets right and say nothing about the three failing cases.",
    ],
    source: examGuideSource(
      "3.5",
      "Providing specific test cases with example input and expected output to fix edge case handling",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "If you give it something that comes back pass or fail, Claude can close that loop itself.",
      },
    ],
  },
  {
    id: "core-d3-040",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s5",
    question:
      "A nightly CI job uses Claude Code to apply dependency updates and open pull requests. Most updates are patch or minor releases that change a version number and pass the existing tests. Next week a major release of your authentication library arrives: it drops the built-in session store, and its notes offer two replacements, a Redis adapter or signed cookies, with different hosting needs. The team wants a person to approve the approach for upgrades like this, but no extra steps for routine updates. Which TWO changes fit? (Select 2)",
    options: [
      "Send every update, patch releases included, through a planning step whose plan a person approves before the job applies any change.",
      "Let the job apply patch and minor updates directly and open the pull request once the existing tests pass, without a planning step.",
      "Let the job apply the major upgrade directly and rely on the test suite to show which of the two replacements works better.",
      "For the major upgrade, run the job in plan mode to post the proposed approach for review, and let a follow-up run implement it after approval.",
      "Let the job apply the major upgrade directly with the first replacement in the release notes, so that a pull request is ready for review.",
    ],
    correct: [1, 3],
    explanation:
      "The choice depends on scope and on the approval requirement. Routine updates are well-understood changes with a clear scope, so direct execution backed by the existing tests is proportionate. The major upgrade forces a choice between two valid approaches with different infrastructure, which is what plan mode is for; posting the plan gives the team its approval, and a later run carries it out. Picking one option in direct execution skips that choice.",
    optionExplanations: [
      "Planning every patch release adds the extra step the team explicitly does not want for routine updates.",
      "Version bumps that pass the existing tests are well-scoped changes, so direct execution fits.",
      "Trying an approach directly skips the approval the team requires and risks redoing the work if the other replacement turns out better.",
      "Plan mode fits changes with several valid approaches, and the posted plan lets a person approve it before a follow-up run changes anything.",
      "The pull request arrives with the approach already chosen and built, so the person approves code instead of the approach and may have to reject it.",
    ],
    source: examGuideSource(
      "3.4",
      "Plan mode is designed for complex tasks involving large-scale changes, multiple valid approaches, architectural decisions, and multi-file modifications",
    ),
    docs: [
      {
        label: "Claude Code docs: Common workflows",
        url: "https://code.claude.com/docs/en/common-workflows.md",
        quote: "For changes you want to review first, switch to plan mode.",
      },
    ],
  },
  {
    id: "core-d3-041",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s4",
    question:
      'Sessions in packages/legacy/ sometimes write Jest tests and sometimes Mocha tests. /memory lists the root CLAUDE.md, which says "use Jest", and packages/legacy/CLAUDE.md, which says "use Mocha". What fixes this?',
    options: [
      "Scope the root line: Jest everywhere except packages/legacy/, which uses Mocha.",
      "Restart the sessions, since the deeper CLAUDE.md overrides the root one.",
      "Mark the Mocha line in packages/legacy/CLAUDE.md as IMPORTANT.",
      "Copy the Mocha line into the root CLAUDE.md, next to the Jest line.",
    ],
    correct: [0],
    explanation:
      "The deeper CLAUDE.md does not replace the root one: all files that load are joined into the context, so both instructions are present at once. When two instructions contradict each other, Claude may follow either. The fix is to remove the conflict, for example by scoping the root line so that both files agree. The guide names the levels of the hierarchy; how the files combine is described in the current docs.",
    optionExplanations: [
      "With the root line scoped, both files agree and nothing in the context contradicts the Mocha rule.",
      "Loaded files are combined, not replaced, so a restart loads the same two contradicting lines again.",
      "Emphasis does not remove the contradiction; the docs advise removing conflicting instructions instead.",
      "Both lines would then sit in the root file, so every session in the repository would get the contradiction.",
    ],
    source: examGuideSource("3.1", "Diagnosing configuration hierarchy issues"),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "All discovered files are concatenated into context rather than overriding each other.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote: "if two instructions contradict each other, Claude may pick one arbitrarily.",
      },
    ],
  },
  {
    id: "core-d3-042",
    domain: "D3",
    objectives: ["O13"],
    scenario: "s5",
    question:
      "Your CI job runs claude -p to implement small tickets, then resumes the same session with --resume and asks it to review its own diff before the pull request opens. The review prompt already lists the team's criteria, including null checks and error handling. Over two months this review approved 97% of the diffs, yet human reviewers later found missed null checks and unhandled error paths in 14 of them. One extra CLI call per ticket is acceptable, and the job must stay fully automated. What is the most effective change?",
    options: [
      "Keep resuming the session, but tell it to review like a strict senior engineer and to report at least three problems in every diff.",
      "Run the review as a separate claude -p call in a new session that receives only the diff, the ticket and the team's review criteria.",
      "Move the review criteria into the project CLAUDE.md, so that the resumed session applies the team's checklist more consistently in its review.",
      "Add a human review of every pull request before the automated review runs, so that no diff depends on Claude reviewing its own work.",
    ],
    correct: [1],
    explanation:
      "The session that wrote the code reviews it with its own reasoning still in context, so it tends to confirm its choices; an independent instance that never saw that reasoning catches more. A separate claude -p call costs exactly the one extra call the stem allows and keeps the job automated. A stricter persona in the same session keeps the same blind spot, and a quota of findings adds noise instead of finding the missed issues.",
    optionExplanations: [
      "The reviewer still shares the author's context, and a fixed quota of findings produces filler issues rather than the missed ones.",
      "A new session has not seen how the code was written, so it reviews the diff independently, at the cost of one extra call.",
      "The criteria are already in the review prompt; the problem is that the reviewer is the same session that wrote the code.",
      "A required human step breaks the requirement that the job stays fully automated.",
    ],
    source: examGuideSource(
      "3.6",
      "Session context isolation: why the same Claude session that generated code is less effective at reviewing its own changes compared to an independent review instance",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote: "A second session is also the easiest independent reviewer you can get.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote: "A reviewer that's asked to find problems will always find *something*.",
      },
    ],
  },
  {
    id: "core-d3-043",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      'Your .claude/rules/ui.md has paths: ["src/ui/**/*.ts"]. Claude applies it to hooks in src/ui/, but not to the .tsx components in src/ui/forms/. Other apps and the CSS files in src/ui/ have their own rules. Which paths value fits?',
    options: [
      '["src/ui/**/*"], so that every file in src/ui/ matches',
      '["**/*.{ts,tsx}"], so that every component in the repo matches',
      '["src/ui/**/*.{ts,tsx}"], so that both file types in src/ui/ match',
      "No paths field, so that the rule loads in every session",
    ],
    correct: [2],
    explanation:
      "The current pattern matches only .ts files, so components in .tsx files never load the rule. Brace expansion adds the second extension in one pattern, and ** keeps nested folders such as src/ui/forms/ covered. src/ui/**/* would also pull in the CSS files, **/*.{ts,tsx} would reach the other apps, and removing paths would load the rule in every session.",
    optionExplanations: [
      "This matches every file type in src/ui/, including the CSS files that have their own rules.",
      "This matches TypeScript files in every app, which brings these rules into apps that have their own.",
      "Both extensions at any depth below src/ui/, and nothing else.",
      "Without paths, the rule loads at launch in every session, including work on the other apps and the CSS files.",
    ],
    source: examGuideSource(
      "3.3",
      'Creating .claude/rules/ files with YAML frontmatter path scoping (e.g., paths: ["terraform/**/*"])',
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "You can specify multiple patterns and use brace expansion to match multiple extensions in one pattern:",
      },
    ],
  },
  {
    id: "core-d3-044",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s4",
    question:
      "While working through a legacy codebase, Claude Code has found three problems: reports/export.py drops the last row of every CSV, cli/main.py has a typo in its help text, and api/cache.py builds cache keys without the user's locale. None of the fixes needs to touch another of these files, and each file has a different owner who reviews changes in their area. A colleague suggests handling all three in one detailed message to save time. How should you proceed?",
    options: [
      "Describe all three in one detailed message but ask for three separate commits, so that each owner can review only the commit for their file.",
      "Have the Explore subagent map how the three modules depend on each other first, so that hidden interactions between the fixes come to light.",
      "Start in plan mode for all three, so that Claude designs one combined approach that the three owners can approve together in one pass.",
      "Fix them one at a time, each in its own message with its own check, and send each change to its owner as soon as it is done.",
    ],
    correct: [3],
    explanation:
      "One combined message pays off when fixes interact, because Claude can then account for how one change affects another. Here no fix touches another file and each owner reviews alone, so the problems are independent and each fix is easier to check on its own. Separate commits ease the review but still bundle three fixes into one round of work. Mapping dependencies or planning a combined approach adds effort where the stem already shows there is nothing to combine.",
    optionExplanations: [
      "Separate commits help the reviewers, but bundling independent fixes in one message gains nothing and makes each fix harder to verify on its own.",
      "The fixes stay within their own files, so there are no interactions to find; this is discovery work the situation does not need.",
      "Plan mode suits complex changes with design decisions, and a combined plan for three unrelated fixes works against separate reviews.",
      "Independent problems are best fixed one after another, each verified and reviewed on its own.",
    ],
    source: examGuideSource(
      "3.5",
      "When to provide all issues in a single message (interacting problems) versus fixing them sequentially (independent problems)",
    ),
  },
  {
    id: "core-d3-045",
    domain: "D3",
    objectives: ["O20"],
    scenario: "s4",
    question:
      'Your team\'s migration workflow hands the search for every call of the old PaymentClient to the Explore subagent, with the instruction "return all matches with their surrounding code, so nothing gets lost". The main session still reaches about 85% of its context before implementation starts, and design decisions from early in the session later survive only as vague summaries. Implementation needs every call site, but not the surrounding code. What should you change?',
    options: [
      "Ask the Explore subagent for a compact result: every call site as file and line, grouped by usage pattern, without the surrounding code.",
      "Run the search in the main session with Grep instead, so that no detail gets lost on the way between the subagent and the main session.",
      "Run /compact right after the search phase, so that the main session has room for implementation while the search results remain available.",
      "Write the full search output to a file and import it into CLAUDE.md with @, so that every later session has the complete list as well.",
    ],
    correct: [0],
    explanation:
      "A subagent protects the main context only if it hands back a summary; told to return everything, it passes its verbose output straight into the main session. Asking for file and line per call site keeps what implementation needs and drops the rest. Searching in the main session makes the problem worse, /compact is the kind of summary that already blurred the design decisions, and an import loads the whole output into every session.",
    optionExplanations: [
      "Explore then isolates the verbose search and returns only what implementation needs, which keeps the main context free.",
      "All search output would then land directly in the main context, which is the problem you want to solve.",
      "Compaction is what already reduced the design decisions to vague summaries, and the search detail would be summarized the same way.",
      "Imported files load into context together with the CLAUDE.md that references them, so every session would carry the full output.",
    ],
    source: examGuideSource(
      "3.4",
      "The Explore subagent for isolating verbose discovery output and returning summaries to preserve main conversation context",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "This keeps exploration results out of your main conversation context.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Imported files are expanded and loaded into context alongside the CLAUDE.md that references them.",
      },
    ],
  },
  {
    id: "core-d3-046",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your team is splitting up a 900-line root CLAUDE.md in a repository with 30 packages. Which TWO of these entries should become .claude/rules/ files with a paths pattern, rather than stay in the root CLAUDE.md, move into one directory's CLAUDE.md, or become a skill? (Select 2)",
    options: [
      "Conventions for the Dockerfiles that sit at the root of each of the 30 packages and must all follow the same base-image rules.",
      "The build, test and lint commands that apply to every change in the repository, no matter which file is being edited.",
      "Conventions for the generated client in packages/sdk/gen/, a single folder whose maintainers want the notes next to the code in a file they own.",
      "Rules for the GraphQL schema files (*.graphql), which 22 of the packages each keep for the part of the schema they own.",
      "The release checklist that a maintainer works through step by step about once a month when cutting a new version.",
    ],
    correct: [0, 3],
    explanation:
      "Path-scoped rules fit conventions for a file type that appears in many directories: one glob pattern covers all packages, and the rule loads only when such a file is worked on. Commands needed for every change belong in the root CLAUDE.md. Conventions for one folder whose maintainers want their own file there fit a CLAUDE.md in that folder. A procedure used once a month fits a skill, which loads only when it is used.",
    optionExplanations: [
      "The Dockerfiles are spread across 30 directories, so one glob pattern covers them all and loads the rules only when one is edited.",
      "These commands are needed in every session, so they belong in the always-loaded root CLAUDE.md.",
      "The conventions apply to one folder whose maintainers want their own file there, which is what a directory-level CLAUDE.md offers.",
      "Schema files spread across many packages are defined by file type, not by directory, so a glob pattern is the natural fit.",
      "A step-by-step procedure used once a month fits a skill, which loads when it is needed rather than whenever a matching file is open.",
    ],
    source: examGuideSource(
      "3.3",
      "Choosing path-specific rules over subdirectory CLAUDE.md files when conventions must apply to files spread across the codebase",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "If an entry is a multi-step procedure or only matters for one part of the codebase, move it to a [skill](https://code.claude.com/docs/en/skills.md) or a [path-scoped rule](#organize-rules-with-claude/rules/) instead.",
      },
    ],
  },
  {
    id: "core-d3-047",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s6",
    question:
      "You use Claude Code to build parts of your document extraction system, and each of these tasks has already had one round of work. For which TWO is giving Claude two or three concrete input/output examples the most effective next step? (Select 2)",
    options: [
      "A retry policy for the OCR service, whose failure modes and rate limits nobody on the team has looked at yet.",
      "Three bugs in the shared table parser, whose fixes all change how merged cells are split into columns.",
      'Normalizing supplier names: for the same supplier, three runs returned "Müller GmbH", "Müller" and "Müller Gmbh." after your one-line rule.',
      "Extracting invoice totals: three runs returned different totals for the same scanned invoice, whose total line is cut off in the scan.",
      'Turning payment terms such as "net 30, 2% 10 days" into JSON: one run produced discountDays, another discount.days, a third dropped the discount.',
    ],
    correct: [2, 4],
    explanation:
      "Input/output examples work best when you know the result you want but a description in words is read differently from run to run, as with the supplier names and the payment terms. The differing totals have another cause: the value is missing from the source, so examples cannot supply it. Unknown failure modes call for the interview pattern, and interacting bugs for one detailed message that covers all of them.",
    optionExplanations: [
      "Nobody knows the failure modes yet, so having Claude ask questions first (the interview pattern) fits better than examples.",
      "Fixes that interact are best described together in one detailed message, so that Claude can account for all of them at once.",
      "You know the canonical name you want, and a few before-and-after pairs show the suffix handling more precisely than a one-line rule.",
      "The runs differ because the total is missing from the scan, not because a description is ambiguous; examples cannot supply a value the source lacks.",
      "The target structure is known but was read differently in each run; two or three complete input/output pairs pin down the fields and the discount.",
    ],
    source: examGuideSource(
      "3.5",
      "Providing 2-3 concrete input/output examples to clarify transformation requirements when natural language descriptions produce inconsistent results",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure.",
      },
    ],
  },
  {
    id: "core-d3-048",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "You have two requirements. The team's commit-message conventions must apply for every developer and in CI runs, with nothing to copy by hand. Your personal preference for short answers, which you want in all four repositories you work in and the next one you clone, must never reach your teammates. Which TWO placements together meet both requirements? (Select 2)",
    options: [
      "The commit-message conventions in the CLAUDE.md at the repository root, committed so that everyone who clones the repository gets them.",
      "The commit-message conventions in your own ~/.claude/CLAUDE.md, with a wiki page that asks every new member to copy them into theirs.",
      "Your preference for short answers in your user-level ~/.claude/CLAUDE.md, which loads in all your projects and stays on your machine.",
      "Your preference for short answers in a CLAUDE.local.md in this repository, which is kept out of version control through .gitignore.",
      'The commit-message conventions in a committed .claude/rules/commits.md with paths: ["**/*.ts"], so that they load only while code changes.',
    ],
    correct: [0, 2],
    explanation:
      "Instructions reach the whole team when they live in a project-level file under version control, such as the root CLAUDE.md. Instructions in the user-level ~/.claude/CLAUDE.md apply to you in every project and are not shared. Copying from a wiki is the manual step the first requirement rules out, a CLAUDE.local.md covers only one repository, and a path pattern on TypeScript files ties commit rules to an unrelated file type.",
    optionExplanations: [
      "A committed project-level CLAUDE.md reaches everyone who clones the repository, with no setup on their side.",
      "User-level files are not shared through version control, so others would have to copy them by hand, which the first requirement rules out.",
      "The user-level file applies to all your projects and is never shared with teammates.",
      "This keeps the preference private, but only in this one repository, not in the other repositories you work in. (CLAUDE.local.md is described in the current docs, not in the guide.)",
      "A commit message can be written while no TypeScript file has been opened, so the rule may be missing exactly when it is needed.",
    ],
    source: examGuideSource("3.1", "That user-level settings apply only to that user"),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Project architecture, coding standards, common workflows | Team members via source control",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "User instructions | ~/.claude/CLAUDE.md, or CLAUDE.md in the directory you set as CLAUDE_CONFIG_DIR | Personal preferences for all projects | Code styling preferences, personal tooling shortcuts | Only you (all projects)",
      },
    ],
  },
  {
    id: "core-d3-049",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s4",
    question:
      "A ticket asks for live order-status updates in your web app. The change will probably touch only three files, but it could use WebSockets, server-sent events or polling: WebSockets need sticky sessions on the load balancer, server-sent events need a longer proxy timeout, and polling raises database load. Each infrastructure change takes the platform team about a week, so a wrong choice costs a sprint. A colleague says three files is too small for plan mode. How should you proceed?",
    options: [
      "Use direct execution with WebSockets and ask the platform team to set up sticky sessions now, so that the infrastructure is ready when the code is.",
      "Use plan mode to compare the three options against your infrastructure and load, settle on one, then implement the chosen approach.",
      "Use direct execution with server-sent events, since a three-file change is well-scoped and the proxy timeout is the smallest infrastructure change.",
      "Have Claude implement all three options behind a feature flag in direct execution, so that the platform team can choose after trying each one.",
    ],
    correct: [1],
    explanation:
      "Plan mode is not only for changes that touch many files; it is for tasks with several valid approaches and architectural consequences. Each option here needs a different infrastructure change that takes a week, so a wrong choice is exactly the costly rework that planning first avoids. Picking WebSockets without comparing commits the platform team to work that may be wasted, and building all three multiplies code that will mostly be thrown away.",
    optionExplanations: [
      "The choice is made without comparing the options, so a week of platform work may go into an approach that turns out wrong.",
      "Plan mode fits a choice between approaches with different infrastructure needs, and settling it first avoids a wasted week of platform work.",
      "File count alone does not make a change well-scoped; the choice between approaches with different infrastructure needs is what calls for plan mode.",
      "Three implementations mean three times the work, and every option still needs its week of infrastructure change before it can be tried.",
    ],
    source: examGuideSource(
      "3.4",
      "choosing between integration approaches with different infrastructure requirements",
    ),
    docs: [
      {
        label: "Claude Code docs: Permission modes",
        url: "https://code.claude.com/docs/en/permission-modes.md",
        quote: "Plan mode tells Claude to research and propose changes before starting the work.",
      },
    ],
  },
  {
    id: "core-d3-050",
    domain: "D3",
    objectives: [],
    scenario: "s5",
    question:
      "Your CI review runs claude -p with --output-format json and a --json-schema requiring file, line and message. Some runs crash the posting script: the response has no structured_output field. What should the script do?",
    options: [
      "Check that structured_output is present, and fail the job visibly if not",
      "Fall back to extracting file:line pairs from the result text with a regex",
      "Switch to --output-format stream-json and collect findings from its events",
      "Drop --json-schema and ask for one JSON object per finding in the prompt",
    ],
    correct: [0],
    explanation:
      "If a run ends without valid structured output, for example because Claude declined the request, the response has no structured_output field, so the script has to check for it before posting. Failing visibly keeps the missing review from going unnoticed. A regex fallback brings back the fragile parsing the schema replaced, stream-json enforces no shape, and a prompt request enforces nothing.",
    optionExplanations: [
      "The docs say to check that structured_output is present before using it; a visible failure shows that this run produced no findings.",
      "A regex over free text breaks as soon as a finding is phrased differently, the fragility the schema was added to remove.",
      "stream-json delivers the run as a stream of events; it does not enforce a shape on the answer.",
      "A prompt request usually works but enforces nothing, so missing or malformed findings remain possible.",
    ],
    source: examGuideSource(
      "3.6",
      "--output-format json and --json-schema CLI flags for enforcing structured output in CI contexts",
    ),
    docs: [
      {
        label: "Claude Code docs: Headless / programmatic usage",
        url: "https://code.claude.com/docs/en/headless.md",
        quote:
          "To get output conforming to a specific schema, use --output-format json with --json-schema and a JSON Schema definition.",
      },
      {
        label: "Claude Code docs: Headless / programmatic usage",
        url: "https://code.claude.com/docs/en/headless.md",
        quote: "Before your script uses `structured_output`, check that the field is present.",
      },
    ],
  },
  {
    id: "core-d3-051",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "In your monorepo, packages/web/CLAUDE.md contains the line @docs/standards/accessibility.md, meant to pull in the accessibility standards that the accessibility team keeps in docs/standards/ at the repository root. Sessions start at the repository root. When they work in packages/web/, Claude ignores those standards, and /context all lists packages/web/CLAUDE.md but no accessibility file. The standards must stay a single file, and the backend packages must not load them. What should you change?",
    options: [
      "Move the import line into the root CLAUDE.md, so that the accessibility standards load in every session, wherever in the repository it starts.",
      "Copy accessibility.md into packages/web/docs/standards/, so that the existing import line finds a file next to the package's own CLAUDE.md.",
      "Change the line to @../../docs/standards/accessibility.md, since a relative import is resolved from the file that contains the import line.",
      'Wrap the path in quotes, as in @"docs/standards/accessibility.md", so that Claude Code reads it as one complete path from the repository root.',
    ],
    correct: [2],
    explanation:
      "/context all shows the package's CLAUDE.md but no imported file, so the import itself fails. A relative import path is resolved from the file that contains it, not from the repository root, so @docs/standards/... points to packages/web/docs/standards/, which does not exist. A path up to the root loads the one standards file for the web package only. A copy next to the package would load too, but it breaks the single-file requirement. Note: the guide covers @import in package CLAUDE.md files; how relative paths resolve comes from the current docs.",
    optionExplanations: [
      "An import in the root CLAUDE.md loads in every session, so the backend packages would carry the accessibility standards too.",
      "The copy would load, but it is a second file that drifts from the one the accessibility team maintains.",
      "The path now leads from packages/web/ up to the root, so the import finds the one shared standards file.",
      "According to the current docs, a path wrapped in quotes is not imported at all, and quotes do not change where a relative path starts.",
    ],
    source: examGuideSource(
      "3.1",
      "Using @import to selectively include relevant standards files in each package's CLAUDE.md based on maintainer domain knowledge",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "Relative paths resolve relative to the file containing the import, not the working directory.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote: "A path wrapped in quotes isn't imported at all, with or without the backslashes.",
      },
    ],
  },
  {
    id: "core-d3-052",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Last week the platform team added SQL injection checks to the project's /review skill in .claude/skills/review/, and teammates' reviews now flag unsafe queries. One developer's reviews still use the old format and never mention SQL. Months ago, that developer created ~/.claude/skills/review/ with a shorter output style, which they still want for quick reviews. The developer must get the team's checks, including later updates, and keep the short variant. What should they do?",
    options: [
      "Rename the personal skill, its folder and any name field, for example to review-brief, so that /review runs the team's skill and the short variant stays available.",
      "Copy the new SQL injection checks into the personal skill, and repeat this whenever the platform team changes the project's /review skill.",
      "Replace the project's .claude/skills/review/SKILL.md with the shorter variant plus the new checks, so that the team keeps a single review skill.",
      "Add disable-model-invocation: true to the personal skill, so that the project's /review skill takes over whenever a review is requested.",
    ],
    correct: [0],
    explanation:
      "Only this developer misses the change, and only this developer has a personal skill with the same name. When a personal and a project skill share a name, the current docs say the personal one runs, so /review never reaches the team's version. The guide's practice is to give personal variants their own names: the team skill and its future updates then run under /review, and the short style stays available under the new name. Copying checks by hand keeps the same shadowing and drifts with every update.",
    optionExplanations: [
      "With its own name, the personal variant no longer hides the team's skill, and both stay available.",
      "The personal skill keeps hiding the team's skill, and every later change must be copied by hand, which drifts.",
      "Editing the shared skill changes the output for every teammate, which is what personal variants are meant to avoid.",
      "This only stops Claude from loading the skill on its own; typing /review still runs the personal skill.",
    ],
    source: examGuideSource(
      "3.2",
      "Personal skill customization: creating personal variants in ~/.claude/skills/ with different names to avoid affecting teammates",
    ),
    docs: [
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Enterprise over personal, and personal over project. With deploy in both ~/.claude/skills/ and the project's .claude/skills/, /deploy runs the personal one",
      },
      {
        label: "Claude Code docs: Skills",
        url: "https://code.claude.com/docs/en/skills.md",
        quote:
          "Set to true to prevent Claude from automatically loading this skill. Use for workflows you want to trigger manually with /name.",
      },
    ],
  },
  {
    id: "core-d3-053",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your .claude/rules/sql.md has paths: [\"**/*.sql\"] and holds the team's SQL conventions: explicit column lists, no SELECT *, and an index for every new foreign key. Reports in the reports/ folders of your 12 services follow them. Schema changes, however, are Alembic migrations in each service's alembic/versions/ folder, which are Python files, and there Claude ignores the conventions. New services are added regularly, and other Python code must not load the rule. What should you change?",
    options: [
      'Change the pattern to "**/*.{sql,py}", so that the rule loads for every kind of file that can contain SQL statements.',
      "Add a CLAUDE.md with the SQL conventions to each service's alembic/versions/ folder, so that migrations pick them up there.",
      "Remove the paths field from the rule, so that the SQL conventions load in every session, whatever file Claude is editing.",
      'Add "**/alembic/versions/*.py" to the rule\'s paths, so that it also loads for the migration files of every service.',
    ],
    correct: [3],
    explanation:
      "A path-scoped rule loads only when Claude works on a file that matches one of its patterns, and Alembic migrations are .py files, so **/*.sql never matches them. A second pattern for the migration folders covers every service, including new ones, while other Python code stays out. Copies of the conventions in each migrations folder would load too, but they drift apart and must be added for every new service. Widening the pattern to all .py files, or dropping paths, loads the rule where it does not belong.",
    optionExplanations: [
      "Every Python file would load the rule, which the stem rules out for code outside the migrations.",
      "Twelve copies drift apart, and every new service needs another one; one glob pattern covers files spread across services.",
      "Without paths the rule loads in every session, including all work that has nothing to do with SQL.",
      "A rule can list several patterns; this one matches the migration files in every service and nothing else.",
    ],
    source: examGuideSource(
      "3.3",
      "Choosing path-specific rules over subdirectory CLAUDE.md files when conventions must apply to files spread across the codebase",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "A path-scoped rule loads when Claude uses the Read, Write, or Edit tool on a matching file.",
      },
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "You can specify multiple patterns and use brace expansion to match multiple extensions in one pattern:",
      },
    ],
  },
  {
    id: "core-d3-054",
    domain: "D3",
    objectives: ["O16"],
    scenario: "s2",
    question:
      "Your team's rule that no code may log email addresses, card numbers or access tokens lives in a project skill, /secure-coding, which developers are asked to run before they open a pull request. Last month three merged changes logged customer emails; in two of them, nobody had run the skill during the session. The rule applies to every change in the repository, and code review remains the final check. Where should the rule live?",
    options: [
      "Keep the skill and sharpen its description, so that Claude loads it on its own whenever a change in the session involves logging.",
      "In the project CLAUDE.md, which loads in every session, so that the rule is in context whenever Claude writes any code.",
      "Keep the skill and add context: fork to it, so that its checks run in an isolated context with Claude's full attention.",
      'In a .claude/rules/logging.md file with paths: ["**/logging/**"], so that the rule loads whenever logging code is edited.',
    ],
    correct: [1],
    explanation:
      "Skills load on demand, so a rule kept in a skill applies only in sessions where someone, or Claude, invokes it; two of the three leaks came from such sessions. A standard that applies to every change belongs in CLAUDE.md, which is always loaded. A sharper description still leaves loading to Claude's judgment, which is the tempting half-fix. Code review stays as the final check, so the stem does not call for a hook.",
    optionExplanations: [
      "Claude may load a skill when it seems relevant, but that stays a judgment call; sessions that skip it would still miss the rule.",
      "A universal standard belongs in CLAUDE.md, which is in context in every session.",
      "context: fork changes where the skill runs, not whether it runs; sessions without the skill still miss the rule.",
      "The rule applies to every change, but this pattern loads it only for files under logging/ folders, so most changes would miss it.",
    ],
    source: examGuideSource(
      "3.2",
      "Choosing between skills (on-demand invocation for task-specific workflows) and CLAUDE.md (always-loaded universal standards)",
    ),
    docs: [
      {
        label: "Claude Code docs: Memory",
        url: "https://code.claude.com/docs/en/memory.md",
        quote:
          "For task-specific instructions that don't need to be in context all the time, use skills instead, which only load when you invoke them or when Claude determines they're relevant to your prompt.",
      },
    ],
  },
  {
    id: "core-d3-055",
    domain: "D3",
    objectives: ["O20"],
    scenario: "s4",
    question:
      "A task in your developer tool replaces the in-house feature-flag client of a 600-file service with a vendor SDK. It runs in one session: find every place a flag is read, list which flags each of the 35 environment configs overrides, agree on a mapping to the vendor's flags with the engineer, then change the code. In past runs the context filled up before implementation began. Which TWO phases should go to the Explore subagent? (Select 2)",
    options: [
      "Agreeing with the engineer on how each old flag maps to a vendor flag, since these decisions are discussed one at a time.",
      "Finding every place the service reads a flag, returned as file, line and flag name rather than the full matching code.",
      "Changing the code at each call site, so that the edits happen in a separate context and the main session stays small.",
      "Reading the one file that defines the flag client's interface, so that the main session never has to open it itself.",
      "Going through the 35 environment configs and reporting the flags each one overrides, as a short table per environment.",
    ],
    correct: [1, 4],
    explanation:
      "The Explore subagent suits verbose discovery: it searches and reads in its own context and returns a summary, so the main session keeps room for the design discussion and the implementation. The repository-wide search for flag reads and the sweep through 35 configs are exactly that kind of phase. The mapping needs the engineer in the main conversation, the edits need the agreed mapping and Explore makes no changes, and a single interface file is a small, targeted read with nothing to isolate.",
    optionExplanations: [
      "This is a back-and-forth with the engineer, and its decisions are needed later in the main session.",
      "A broad search produces many matches; Explore keeps them out of the main context and returns a compact list.",
      "Explore searches and reads without making changes, and the edits depend on the mapping agreed in the main session.",
      "One short file adds little context; delegating it adds a round trip without saving anything worth mentioning.",
      "Reading 35 config files is verbose discovery; only the resulting table needs to reach the main session.",
    ],
    source: examGuideSource(
      "3.4",
      "Using the Explore subagent for verbose discovery phases to prevent context window exhaustion during multi-phase tasks",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote:
          "Claude delegates to Explore when it needs to search or understand a codebase without making changes. This keeps exploration results out of your main conversation context.",
      },
    ],
  },
  {
    id: "core-d3-056",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s4",
    question:
      "Your team uses Claude Code to build internal developer tools, and you are planning the next five tasks. For which TWO is it best to have Claude ask you questions before any code is written, rather than starting from examples, tests or a direct request? (Select 2)",
    options: [
      "Adding offline mode to the internal mobile app; nobody on the team has built sync before, and two devices can edit the same record.",
      "Converting 300 legacy config files to YAML; you know the exact target format, but two attempts so far formatted nested lists differently.",
      "Fixing a crash in the CLI's argument parser; the stack trace points to one function, and a failing test already reproduces the crash.",
      "Adding the team's first job queue for long-running builds, where workers can die mid-build and developers can cancel builds.",
      "Adding retries to the deploy tool's API client; which errors to retry and how often are open, but the team's retry ADR defines both.",
    ],
    correct: [0, 3],
    explanation:
      "The interview pattern helps when the open questions are design considerations nobody has thought through yet, typically in an unfamiliar domain: conflict handling for offline sync, or what happens to queued jobs when workers die or builds are cancelled. Claude's questions surface these before code bakes in a choice. Where the target is already known, other techniques fit better: concrete examples for a known format, a direct fix for a reproduced crash, and the written decision record for the retry rules.",
    optionExplanations: [
      "Conflicting edits raise design questions in an unfamiliar area; Claude's questions surface the options before any code is written.",
      "The target format is known; two or three input/output examples fix inconsistent results more directly.",
      "The scope is clear and a failing test exists; a direct fix is proportionate.",
      "Dead workers and cancellations are failure modes the team has not handled before; an interview brings out the decisions they need.",
      "The open points look like design questions, but the ADR already settles them; pointing Claude to it is enough.",
    ],
    source: examGuideSource(
      "3.5",
      "Using the interview pattern to surface design considerations (e.g., cache invalidation strategies, failure modes) before implementing solutions in unfamiliar domains",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "When you don't know exactly what you want yet, you don't have to work it all out before you prompt. Ask Claude to interview you instead:",
      },
    ],
  },
  {
    id: "core-d3-057",
    domain: "D3",
    objectives: ["O08"],
    scenario: "s4",
    question:
      "In plan mode, Claude has proposed how to move the webhook handlers of 12 services to the new event schema, and you agree with the plan for all 12 services. How should the work continue?",
    options: [
      "Keep plan mode on and have Claude ask before it starts each service.",
      "Copy the plan into the project CLAUDE.md for a fresh session to run.",
      "Approve the plan, so Claude leaves plan mode and implements it.",
      "Have the Explore subagent apply the plan, to keep edits out of context.",
    ],
    correct: [2],
    explanation:
      "Plan mode is for investigating and settling the approach; once the plan is agreed, the implementation is well understood and runs as direct execution. Approving the plan ends plan mode and lets Claude carry out exactly what was agreed. Staying in plan mode only delays the edits, a plan copied into CLAUDE.md would load in every later session, and Explore is not built to make changes.",
    optionExplanations: [
      "Plan mode usually blocks edits through the file tools until a plan is approved, so staying in it delays the work without adding a decision.",
      "CLAUDE.md loads in every later session, so a one-off plan would stay in the team's context long after the migration.",
      "Approval switches from planning to execution, so the agreed plan is carried out.",
      "Explore searches and reads without making changes and has no Edit or Write tool, so it cannot apply the plan.",
    ],
    source: examGuideSource(
      "3.4",
      "Combining plan mode for investigation with direct execution for implementation",
    ),
    docs: [
      {
        label: "Claude Code docs: Permission modes",
        url: "https://code.claude.com/docs/en/permission-modes.md",
        quote:
          "Approving a plan exits plan mode and switches the session to the permission mode each approve option describes, so Claude starts editing.",
      },
    ],
  },
  {
    id: "core-d3-058",
    domain: "D3",
    objectives: ["O13"],
    scenario: "s5",
    question:
      "Your CI review job runs claude -p, and the team's review criteria and fixture list live in the project CLAUDE.md; reviewers rated its comments useful. Two weeks ago someone added --bare to the command because it starts faster. Since then, comments flag correct fixture use as wrong and miss the team's error-handling rules. The criteria must stay in the CLAUDE.md that local sessions use too, every run must apply them, and start time does not matter. What should you change?",
    options: [
      "Copy the review criteria and the fixture list into the prompt string of the CI job, so that the run sees them without loading any file.",
      'Add "Read CLAUDE.md before you review" to the prompt, so that Claude opens the file before it writes its first comment.',
      "Move the criteria into a project skill and invoke it from the prompt, so that the review loads them only when it needs them.",
      "Remove --bare from the review command, so that claude -p loads the project CLAUDE.md at startup as an interactive session does.",
    ],
    correct: [3],
    explanation:
      "The comments got worse exactly when --bare was added. According to the current docs, bare mode skips the automatic loading of CLAUDE.md, skills and hooks, so the CI run lost the project context that CLAUDE.md is meant to provide. Without --bare, claude -p loads CLAUDE.md like an interactive session, and start time is not a concern here. An instruction to read the file is the tempting fix, but it leaves the loading to Claude in each run. Note: the docs recommend --bare for scripted calls and say it will become the default for -p; a bare run needs the context passed explicitly, for example with --append-system-prompt-file.",
    optionExplanations: [
      "A copy in the job drifts from the CLAUDE.md that local sessions use, which breaks the single-source requirement.",
      "Claude may or may not open the file in a given run, so the criteria would not apply reliably.",
      "Bare mode skips skills as well, and the criteria would no longer live in CLAUDE.md as required.",
      "Without --bare, claude -p discovers and loads CLAUDE.md again, so every run gets the criteria.",
    ],
    source: examGuideSource(
      "3.6",
      "CLAUDE.md as the mechanism for providing project context (testing standards, fixture conventions, review criteria) to CI-invoked Claude Code",
    ),
    docs: [
      {
        label: "Claude Code docs: Headless / programmatic usage",
        url: "https://code.claude.com/docs/en/headless.md",
        quote:
          "Add --bare to reduce startup time by skipping auto-discovery of your hooks, skills, custom commands, subagents, MCP servers, auto memory, and CLAUDE.md.",
      },
      {
        label: "Claude Code docs: Headless / programmatic usage",
        url: "https://code.claude.com/docs/en/headless.md",
        quote:
          "Without it, claude -p discovers and loads them as an interactive session would, including anything configured in the working directory or ~/.claude.",
      },
    ],
  },
  {
    id: "core-d3-059",
    domain: "D3",
    objectives: ["O13"],
    scenario: "s5",
    question:
      'Your CI review posts inline comments on every push to a pull request. On a typical pull request with four pushes, developers see about 70 comments, some 50 of them repeating earlier ones: fixed issues are raised again in new words, and comments a developer answered with "won\'t fix, intended" return on each push. Issues still open after a push must stay visible. What should you change?',
    options: [
      "On each run, give Claude the earlier findings with their status, fixed, won't fix or open, and have it comment only on what is new or still open.",
      "Resume the previous review session on each push, since it already holds every finding it posted and can skip repeats on its own.",
      "Review only the commits pushed since the last run, so that code that was already reviewed earlier is not commented on again.",
      "Ask Claude to report only high-severity findings on follow-up pushes, so that the number of comments per pull request drops.",
    ],
    correct: [0],
    explanation:
      "Each run reviews the pull request without knowing what earlier runs reported or how developers answered, so it raises the same issues again. Giving it the earlier findings with their status lets it skip what is fixed or accepted and comment only on new or still open issues. A diff of only the new commits looks tempting, but issues from earlier pushes that are still open would then vanish, which the stem rules out.",
    optionExplanations: [
      "With the earlier findings and their status in context, the review can skip settled issues and keep open ones visible.",
      "The session remembers its own comments, but not the developers' replies such as won't fix, which live in the pull request threads.",
      "Open issues from earlier pushes would no longer be reported, although they must stay visible.",
      "Fewer comments, but repeated high-severity findings still come back on every push.",
    ],
    source: examGuideSource(
      "3.6",
      "Including prior review findings in context when re-running reviews after new commits, instructing Claude to report only new or still-unaddressed issues to avoid duplicate comments",
    ),
  },
  {
    id: "core-d3-060",
    domain: "D3",
    objectives: ["O12"],
    scenario: "s6",
    question:
      'Claude Code wrote the amount parser of your extraction system and then 40 tests for it, which all passed. In production, "1.234,56 €" became 1.23456, "(120.00)" lost its minus sign, and batches of 50,000 values took 9 seconds against a 2-second budget. The next component, a tax-rate parser, has a written spec covering its formats, edge cases and the same time budget. How should you build it?',
    options: [
      "Let Claude implement the parser, then have a separate session write tests from the code, so that the tests do not share the author's reasoning.",
      "Have Claude first write tests from the spec, covering formats, edge cases and the time budget, then implement it and iterate on the failures.",
      "Describe the formats and edge cases in a detailed prose prompt, and check the parser by hand against the spec after each round.",
      "Have Claude write the tests and the parser in one step from the spec, then fix the code until all of its tests pass.",
    ],
    correct: [1],
    explanation:
      "Tests written after the code tend to confirm what the code already does, which is how the amount parser passed 40 tests and still failed in production. Writing the tests first from the spec, including the edge cases and the time budget, gives Claude an independent target, and each round's failing tests show it exactly what to fix. Tests written in the same step as the code share its assumptions, and prose plus manual checks leaves each round to interpretation.",
    optionExplanations: [
      "An independent session still derives its tests from the implementation, so they mirror its mistakes; only tests written from the spec give an independent target.",
      "Tests from the spec define expected behaviour and performance up front, and their failures guide each round.",
      "Prose is read inconsistently, and manual checks after each round are slow and easy to get wrong.",
      "Tests written together with the code tend to share its assumptions; writing them first from the spec gives an independent target.",
    ],
    source: examGuideSource(
      "3.5",
      "Writing test suites covering expected behavior, edge cases, and performance requirements before implementation, then iterating by sharing test failures",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "Does it know what done looks like? A goal condition, a spec file, or a failing test it has to turn green.",
      },
    ],
  },
];
