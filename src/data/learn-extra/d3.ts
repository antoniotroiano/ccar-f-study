import type { TopicExtras } from "../../types";

const CHECKED = "2026-12-16";

export const LEARN_EXTRA_D3: Record<string, TopicExtras> = {
  "3.1": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "CLAUDE.md is a markdown file with instructions that Claude Code reads at the start of a session. The docs say it is delivered as a user message after the system prompt, not as part of the system prompt. Claude reads it and tries to follow it, but there is no guarantee of strict compliance, especially for vague or conflicting instructions. Keep that in mind for every question that asks for something that must always happen.",
            "Auto memory is a separate feature: notes Claude writes itself. CLAUDE.md is what you write. This topic is about the second one and about where the files live.",
          ],
        },
        {
          heading: "Where a file lives decides who gets it",
          paragraphs: [
            "The docs list the locations from the broadest scope to the most specific. Managed policy: an organization-wide file at a fixed system path, managed by IT or DevOps, for company standards and security policies, shared with all users in the organization. User instructions: ~/.claude/CLAUDE.md, personal preferences for all your projects, shared with nobody. Project instructions: ./CLAUDE.md or ./.claude/CLAUDE.md, shared with the team through version control. Local instructions: ./CLAUDE.local.md, personal preferences for one project, to be added to .gitignore.",
            "The practical test is who needs the rule. A team convention belongs in the project file, because a teammate never receives your user-level file. A symptom the docs hint at: a new teammate who does not get an instruction often had it only in their own user file. A sandbox URL or personal test data belongs in CLAUDE.local.md. Managed policy files cannot be excluded with the claudeMdExcludes setting, though a session started with CLAUDE.md loading turned off skips them too.",
          ],
        },
        {
          heading: "How the files are loaded",
          paragraphs: [
            "Claude Code loads CLAUDE.md and CLAUDE.local.md from your working directory and the directories above it, but skips the filesystem root itself. Started in shop/api/, it loads shop/CLAUDE.md, then shop/api/CLAUDE.md, then shop/api/CLAUDE.local.md. All files are concatenated into context instead of overriding each other. They are ordered from the highest directory down to the working directory, so instructions closer to where you launched are read last. Inside one directory, CLAUDE.local.md comes after CLAUDE.md.",
            "Files in subdirectories below the working directory are not loaded at launch. Claude Code loads each one when Claude reads, writes or edits a file in that subdirectory. That is why a nested CLAUDE.md does not show up in the list of memory files at launch. In a large monorepo, the claudeMdExcludes setting skips ancestor files that are not relevant to you. It matches absolute paths with glob patterns and can be set at any settings layer.",
            "By default the --add-dir flag does not load CLAUDE.md files from the extra directory. Setting the environment variable CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1 makes it load them.",
          ],
        },
        {
          heading: "Keeping files modular: imports and rules",
          paragraphs: [
            "A CLAUDE.md can import other files with @path/to/file. Imports are expanded and loaded into context alongside the CLAUDE.md that references them. Relative paths resolve relative to the file that contains the import, not the working directory. Imports can import further files up to a depth of four hops. Import parsing skips code spans and fenced code blocks, so wrapping a path in backticks mentions it without importing it.",
            "For larger projects, put topic files under .claude/rules/. All .md files there are found recursively. A rule without a paths field loads at launch like CLAUDE.md. A rule with paths in its frontmatter, for example src/api/**/*.ts, loads only when Claude works with a matching file. That is the way to keep instructions that matter for part of the codebase out of the context the rest of the time.",
            "A point that is easy to get wrong: imports help with organization but do not reduce context, because imported files load together with the CLAUDE.md that imports them. Path-scoped rules do reduce it. The docs recommend under 200 lines per CLAUDE.md, because longer files use more context and reduce adherence. Block-level HTML comments are stripped before the content reaches Claude, so you can leave notes for maintainers without spending context.",
          ],
        },
        {
          heading: "When CLAUDE.md is not enough",
          paragraphs: [
            'Because CLAUDE.md is context and not enforcement, a rule such as "never edit .env" is a request, not a guarantee. The docs say that when something must run at a specific point, for example before every commit or after each file edit, write it as a hook. Hooks run as shell commands at fixed lifecycle events and apply regardless of what Claude decides. A PreToolUse hook is the way to block an action.',
            "Persistence is a related point. After /compact the project-root CLAUDE.md is read again from disk and injected again. Nested CLAUDE.md files and path-scoped rules load again on demand. An instruction given only in the conversation can be lost, so persistent rules belong in a file.",
          ],
        },
        {
          heading: "Debugging an instruction that is ignored",
          paragraphs: [
            'The docs suggest this order. Run /context all and check the list under Memory files to see whether the file loaded at launch. If it is missing there, Claude cannot see it. Remember that a nested file will not be listed at launch. Check that the file is in a location that loads for your session. Make the instruction more specific: "Use 2-space indentation" works better than "format code nicely". Look for conflicting instructions across files, because Claude may pick one arbitrarily. Use /memory to open and edit the files, and the InstructionsLoaded hook to log which files load, when and why.',
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Team standards in ~/.claude/CLAUDE.md, so only one person has them.",
            "One huge file with mixed topics, instead of imports and rules.",
            "The same text copied into several CLAUDE.md files, instead of one imported file.",
            "A must-never rule that lives only in CLAUDE.md.",
            "Contradicting instructions in the user, project and nested files.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A developer adds "run the linter before every commit" and "never touch the migrations folder" to their ~/.claude/CLAUDE.md. A teammate commits a change that skips the linter and edits a migration. Two things went wrong. The file is personal, so the teammate never received it. And even in the project file, these two rules are context: the first needs a hook that runs at the commit step, the second a PreToolUse hook that denies edits to that path.',
            "The fix is to move the team conventions to the project file (or to a file under .claude/rules/, with a paths scope for the migrations folder), keep personal preferences in the user file, and enforce the two hard rules with hooks.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Rules with path scopes (3.3) are the second half of this topic, skills (3.2) hold reusable workflows instead of standing instructions, and hooks (1.5) provide the enforcement that CLAUDE.md cannot. In CI (3.6) there is no interactive user, so the project file and the settings carry the instructions.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a small test project with a layered instruction setup and check with /context which files load when.",
      minutes: 40,
      outcomes: [
        "Place instructions at the right scope: user, project, local and nested",
        "Split a file with an import and a path-scoped rule",
        "Explain why a hook, not CLAUDE.md, enforces a hard rule",
      ],
      steps: [
        {
          action:
            "Create a folder with a git repository, a src/ subfolder and a CLAUDE.md in the root with two project rules. Start Claude Code there and run /context all.",
          why: "You see what loads at launch and where it is listed.",
          expected: "The root CLAUDE.md appears under the memory files.",
          hint: "If it is missing, check the file name and that you started Claude Code in the folder, not above it.",
        },
        {
          action:
            "Add src/CLAUDE.md with one rule. Run /context all again, then ask Claude to read a file in src/ and watch the terminal.",
          why: "Files in subdirectories load on demand, not at launch.",
          expected:
            "The nested file is not listed under Memory files. After Claude reads a file in src/, a Loaded line with its path appears in the terminal.",
          hint: "Create the nested file from your shell, not by asking Claude, so it is not loaded as a side effect.",
        },
        {
          action:
            "Move one of the root rules into a separate docs file and import it with @ from CLAUDE.md. Then create .claude/rules/api.md with a paths field for src/api/**.",
          why: "An import loads at launch, a path-scoped rule only when a matching file is used.",
          expected:
            "The import content is in context at launch, the rule file loads only after Claude opens a file under src/api/.",
          hint: "Test both cases with a file inside and a file outside src/api/.",
        },
        {
          action:
            "Put a personal preference in CLAUDE.local.md, add the file to .gitignore, and ask a question that depends on it.",
          why: "Local files carry per-project personal preferences that the team does not share.",
          expected: "Claude follows the preference, and git status does not list the file.",
          hint: "Check .gitignore before you rely on it.",
        },
        {
          action:
            'Write "never edit .env" in CLAUDE.md, ask Claude to change .env, and note what happens. Then add a PreToolUse hook that denies edits to that file and repeat.',
          why: "CLAUDE.md is context, a hook is enforcement.",
          expected: "With the hook, the edit is blocked every time, whatever Claude decides.",
          hint: "Look at the hooks guide in the cache for the input your hook script receives and how it denies a call.",
        },
      ],
    },
  },
  "3.2": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A skill is a folder with a SKILL.md file. The file has YAML frontmatter that configures the skill, followed by markdown instructions. The directory name becomes the slash command you type, unless the frontmatter sets a name. Only description is recommended, and the docs say all fields are optional. Claude uses the description to decide when to load the skill by itself.",
            "The docs say custom commands were merged into skills: a file in .claude/commands/ and a skill in .claude/skills/ create the same slash command. Command files still work, but a skill is preferred for new work because it can carry supporting files.",
          ],
        },
        {
          heading: "Where a skill lives decides who gets it",
          paragraphs: [
            "Enterprise skills come from the managed settings directory and reach all users where the organization deploys them. Personal skills in ~/.claude/skills/ load in all your projects but are yours alone. Project skills in .claude/skills/ load in that repository, and the docs say to commit them so the team gets them too. A skill in a subdirectory's .claude/skills/ loads when Claude works on files there. Plugin skills are namespaced as /plugin-name:skill-name.",
            "The test is the same as for CLAUDE.md: who needs it. A team workflow belongs in the project. A personal habit belongs in the user folder. A command saved to ~/.claude/commands/ is personal too, so a teammate does not get it.",
            "When the same name exists in several places, the docs give an order: enterprise over personal, and personal over project. With a deploy skill in both ~/.claude/skills/ and the project's .claude/skills/, /deploy runs the personal one. A skill also replaces a file with the same name in .claude/commands/. This explains how a personal variant works: it takes the place of the team skill for you only, and the team copy stays untouched. Giving it a different name is the safer way, because then both exist and you choose.",
          ],
        },
        {
          heading: "Skill or CLAUDE.md",
          paragraphs: [
            "A regular session loads only the description of each skill into context, and the full content loads when the skill is invoked. CLAUDE.md is in context all the time. So a long, task-specific workflow, such as a verbose codebase analysis or a release procedure, belongs in a skill, and universal standards belong in CLAUDE.md. The memory docs make the same point for rules: rules load every session or when matching files are opened, and for task-specific instructions that do not need to be in context all the time, use skills.",
            "Once a skill is invoked, its rendered content enters the conversation as one message and stays there across later turns. The file is not read again. Write guidance as standing instructions, such as run the tests after every edit, not as a one-time step. After compaction only the start of each invoked skill is carried forward, so put the important lines near the top.",
          ],
        },
        {
          heading: "Frontmatter that the exam asks about",
          paragraphs: [
            "context: fork runs the skill in a new subagent. The subagent receives the skill content as its prompt, and it does not see your conversation history, so the instructions must stand on their own. A skill that only contains guidelines such as use these API conventions has no task, and the subagent returns without a useful result. The result comes back to your main conversation as a summary, which is why this is the tool for verbose or exploratory work. The agent field picks the subagent type, for example Explore, and defaults to general-purpose. Note that the built-in Explore and Plan agents start without CLAUDE.md.",
            "allowed-tools lists tools Claude can use without asking during the turn that invokes the skill. The docs are explicit that it does not restrict anything: every tool stays callable, and your permission settings still govern the unlisted ones. In the main conversation the grant clears when you send a message after that turn ends. To remove tools while a skill is active, use disallowed-tools.",
            "disable-model-invocation: true stops Claude from running the skill on its own. Use it for workflows with side effects, such as deploy or commit, where you want to choose the timing. user-invocable: false does the opposite: only Claude can invoke it, which suits background knowledge. argument-hint shows the expected arguments in autocomplete, and the arguments themselves arrive through $ARGUMENTS or positional forms such as $0.",
            "Two more fields are worth knowing. paths limits automatic loading to matching files, with the same glob format as path-specific rules (see 3.3). hooks registers hooks when the skill is invoked.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "A long analysis workflow written into CLAUDE.md.",
            "A team command saved in ~/.claude/commands/ or ~/.claude/skills/.",
            "allowed-tools used as if it were a restriction.",
            "A forked skill that contains only conventions and no task.",
            "A shared skill edited to personal taste, which changes it for everybody.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team has a /analyze-deps skill that prints a 2,000-line report. After running it, developers say Claude forgets earlier instructions. The report fills the main context, and the skill content stays in the conversation as well.",
            "The fix is to add context: fork, so the analysis runs in its own subagent and only the summary returns. The skill text then needs to be a complete task, because the subagent has no access to the conversation. If the workflow has side effects, add disable-model-invocation too.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "3.1 and 3.3 hold standing instructions that are always or conditionally in context, while a skill is invoked work. Hooks (1.5) are the answer when a rule must hold every time, and the skills docs say so as well: a rule Claude skipped should move to a hook. Subagents (1.2, 2.3) are what context: fork starts.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Write a project skill and a personal skill, then test what they load, who gets them, and what context: fork keeps out of your session.",
      minutes: 40,
      outcomes: [
        "Create a skill with frontmatter and arguments",
        "Show that allowed-tools pre-approves but does not restrict",
        "Use context: fork to keep verbose output out of the main conversation",
      ],
      steps: [
        {
          action:
            "In a test repository create .claude/skills/summarize/SKILL.md with a description and instructions that use $ARGUMENTS for a file name. Run it with /summarize and a file.",
          why: "This is the basic form of a project skill.",
          expected: "Claude summarizes the file you pass, and the skill appears in the / menu.",
          hint: "The directory name is the command. If the skill does not show up, check that SKILL.md is the exact file name.",
        },
        {
          action:
            "Create a personal skill with the same name in ~/.claude/skills/ and run /summarize again. Then rename the personal one.",
          why: "When names clash, the precedence order decides which skill runs.",
          expected:
            "The personal skill runs first. After the rename both exist, and you choose which to call.",
          hint: "Look at the text of each skill to tell which one ran. Delete the personal test skill afterwards.",
        },
        {
          action:
            "Add allowed-tools: Read to the project skill. Ask for a task that also needs Bash, then check whether Claude can still call it.",
          why: "allowed-tools pre-approves tools. It does not remove the others.",
          expected:
            "Read runs without a prompt. Bash is still available and follows your normal permission settings.",
          hint: "Compare with disallowed-tools to see what a real removal looks like.",
        },
        {
          action:
            "Create a skill that lists and summarizes every file in a large folder. Run it inline first and note how much context it uses. Then add context: fork and repeat.",
          why: "Forked skills keep verbose work out of your conversation.",
          expected:
            "With the fork only a summary comes back and /context shows less use. The subagent needs a full task in the skill text to work.",
          hint: "Try a version of the forked skill that holds only a style guide and see what the subagent returns.",
        },
        {
          action:
            "Add disable-model-invocation: true to a skill that writes a file. Ask Claude in plain language to do that task, then call the skill by name.",
          why: "Skills with side effects should run only when you decide.",
          expected:
            "Claude does not start the skill on its own. It runs when you type its name at the start of your message.",
          hint: "Write the name at the start of the message. After plain text it only counts as permission.",
        },
      ],
    },
  },
  "3.3": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Rules are markdown files in .claude/rules/. Each file should cover one topic, and the docs say all .md files there are found recursively, so you can group them in folders such as frontend/ and backend/. A rule without a paths field loads at launch with the same priority as .claude/CLAUDE.md. A rule with paths in its YAML frontmatter loads only when Claude works with a matching file.",
            "The purpose is to save context and reduce noise. Terraform conventions do not need to be present while Claude edits a React component. The docs describe rules as loaded every session or when matching files are opened.",
          ],
        },
        {
          heading: "When a path-scoped rule loads",
          paragraphs: [
            "The docs say a path-scoped rule loads when Claude uses the Read, Write or Edit tool on a matching file. It also loads when Claude views a matching file with a Bash command that counts as a read, such as cat or head on a single file. This is broader than editing only, and it matters for questions about when a rule appears in context: reading a file is enough.",
            "A consequence is that the rule is not there before the first matching file is touched. If an instruction must be present from the start of every session, it does not belong in a path-scoped rule.",
          ],
        },
        {
          heading: "Writing the glob",
          paragraphs: [
            "The paths field accepts a YAML list or a comma-separated string. The docs give these patterns: **/*.ts matches all TypeScript files in any directory, src/**/* matches all files under src/, *.md matches markdown files anywhere, /*.md only those directly in the base directory, and src/components/*.tsx matches components directly in that directory, not in subfolders.",
            "That table shows the difference between * and **. In a pattern with a directory, a single star matches only direct children of that directory, and a double star crosses directories. A rule scoped to terraform/* therefore does not match terraform/modules/network/vpc.tf, and terraform/**/* does. Use **/*.test.tsx to cover test files that sit in many places in the tree.",
            "You can list several patterns and use brace expansion, for example src/**/*.{ts,tsx}. Each brace group multiplies the number of patterns, and a rule's whole paths list shares a budget of 1,000 expanded patterns.",
            "Two failure modes are quiet. If the YAML between the frontmatter markers does not parse, Claude Code ignores the frontmatter and loads the rule as if it had no paths, so it loads for everything. A pattern with an unreadable bracket matches nothing. Run claude --debug to see the parse error. paths is the only field Claude Code reads from a rule. Other fields are ignored without an error.",
          ],
        },
        {
          heading: "Rules or a nested CLAUDE.md",
          paragraphs: [
            "A CLAUDE.md in a subdirectory loads when Claude works with files in that directory (see 3.1). It follows the directory structure. A convention that follows file type or naming across the tree, such as test files or API handlers in different packages, does not fit that structure, because you would have to copy the file into every directory. One rule with a glob covers all of them in one place.",
            "The other way round also holds. If the convention belongs to a single directory and all its files, a nested CLAUDE.md or a path rule for that directory both work. Pick the one your team can find easily.",
          ],
        },
        {
          heading: "Other details",
          paragraphs: [
            "Personal rules go into ~/.claude/rules/ and apply in every project. They load before project rules. Neither set overrides the other, and if a user rule and a project rule conflict, Claude may follow either, so keep them consistent.",
            "The rules directory supports symlinks, which allows a shared set of rules across projects. A symlink that points outside your working directory is treated like an external import: it loads only after you approve it, and then only the rules without paths.",
            "For a workflow that is needed only sometimes, the docs recommend a skill instead (see 3.2). A skill can have its own paths field, too.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "The same test conventions copied into a CLAUDE.md in each directory.",
            "All conventions in one always-loaded file.",
            "A pattern with one star for a tree that has nested folders.",
            "An important rule that must apply from the start, hidden behind a paths scope.",
            "A rule file with broken frontmatter that silently loads everywhere.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team moves its Terraform conventions out of the root CLAUDE.md into .claude/rules/terraform.md with paths: terraform/*. Editing terraform/main.tf follows the rules. Editing terraform/modules/network/vpc.tf does not. Nothing is wrong with the rule loading. The pattern only matches files directly inside terraform/.",
            "Changing it to terraform/**/* matches the whole tree. To check, ask Claude to read a deeply nested file and look at /context all, or log loading with the InstructionsLoaded hook.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "3.1 explains where instruction files live and how they load, and this topic is the conditional half of it. 3.2 skills cover the on-demand workflows. A hook (1.5) enforces what a rule only requests.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Create path-scoped rules for a small mixed repository, find out when they load, and fix a glob that misses nested files.",
      minutes: 35,
      outcomes: [
        "Write a rule with a paths field",
        "Observe that a rule loads after a matching file is used",
        "Tell apart * and ** in a pattern",
      ],
      steps: [
        {
          action:
            "Create a folder with src/api/, src/ui/ and infra/modules/network/, a few files in each, and a root CLAUDE.md with one short rule.",
          why: "You need a tree with different kinds of files and a nested folder.",
          expected:
            "A small project where API, UI and infrastructure files are in separate places.",
          hint: "Two or three files per folder are enough.",
        },
        {
          action:
            'Create .claude/rules/api.md with paths ["src/api/**/*.ts"] and a rule such as "Every handler validates its input". Start Claude Code, run /context all, then ask it to read an API file and run /context all again.',
          why: "A path-scoped rule is not in context at launch.",
          expected:
            "The rule is missing at launch and appears after Claude touches a matching file.",
          hint: "Reading counts. You do not need to edit the file.",
        },
        {
          action:
            "Ask Claude to read a file in src/ui/. Check that the API rule does not apply there, then add a second rule file for **/*.test.ts and test the same way with test files in two different folders.",
          why: "A glob matches by pattern, wherever the file sits.",
          expected:
            "The test rule loads for both folders, and the API rule stays out for UI files.",
          hint: "Use the InstructionsLoaded hook to log what loaded and why.",
        },
        {
          action:
            'Create .claude/rules/infra.md with paths ["infra/*"] and read infra/modules/network/main.tf. Then change the pattern to infra/**/* and repeat.',
          why: "A single star does not cross directories.",
          expected: "The first pattern never loads for the nested file, the second does.",
          hint: "Start a fresh session for each try so earlier loads do not hide the result.",
        },
        {
          action:
            "Break the frontmatter of one rule on purpose, for example with an unclosed quote, and run claude --debug. Note what the rule now does.",
          why: "A parse error makes the rule load unconditionally, which is easy to miss.",
          expected:
            "The debug output shows the parse error, and the rule is in context at launch, as if it had no paths.",
          hint: "Compare the /context all output before and after fixing the file.",
        },
      ],
    },
  },
  "3.4": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "In plan mode Claude reads files, runs shell commands to explore, and writes a plan. Edits through Claude's file tools are usually blocked until you approve the edit or the plan, but a shell command that runs during planning can change your files. Non-interactive runs with -p keep the blocks. You enter it with Shift+Tab until the status bar shows plan mode on, by prefixing a prompt with /plan, or by starting a session with claude --permission-mode plan. The Exam Guide describes it as safe exploration and design before committing to changes, which prevents costly rework.",
            "The decision between plan mode and direct execution comes from the scope of the task and your knowledge of the code. The exam asks for that judgment in scenarios, not for a rule that always applies.",
          ],
        },
        {
          heading: "From plan to implementation",
          paragraphs: [
            "When the plan is ready, Claude asks how to proceed. You can approve and let Claude work in auto mode (or auto-accept edits), approve and review each edit yourself, or keep planning and say what to change. Press Ctrl+G to open the plan in your editor and change it first. Approving a plan exits plan mode and switches to the permission mode you chose, so Claude starts editing.",
            "Plan mode is the first half only. A frequent wrong answer is to stay in plan mode while implementing. Plan mode holds back file edits, so the implementation happens after you approve the plan and leave plan mode.",
          ],
        },
        {
          heading: "When to plan and when not to",
          paragraphs: [
            "The Exam Guide says plan mode is designed for complex tasks: large-scale changes, several valid approaches, architectural decisions and changes across many files. Direct execution fits simple, well-scoped changes, such as adding one validation check to one function.",
            "Apply it to the scenarios. Restructuring a monolith into services, migrating a library across many files, or choosing between integration approaches with different infrastructure needs are plan-first tasks: the right approach is not known and a wrong start is expensive. A bug with a clear stack trace and one obvious fix, or a validation check added to one function, is direct. A task can also be mixed: investigate in plan mode, agree on the approach, then execute directly. Plan mode has an overhead, and that is the reason not to use it by default.",
          ],
        },
        {
          heading: "Keeping exploration out of the main context",
          paragraphs: [
            "Exploring a large codebase fills your context with file reads. The docs advise delegating the exploration to a subagent so that only findings come back. Subagents run in separate context windows and report back summaries.",
            "The built-in Explore subagent is a fast agent for searching and analysing a codebase. It can use Bash, but not Edit, Write or NotebookEdit. It takes a thoroughness level of quick, medium or very thorough. A built-in Plan subagent is a planning agent Claude can use in plan mode to design an implementation. It excludes the same editing tools. Both Explore and Plan start without your CLAUDE.md files and the git status snapshot to keep research fast and cheap. That matters if a project rule is needed for the research, because you then have to put it into the prompt.",
            "An investigate request without scope makes Claude read far more files than needed. The fixes are a narrow scope or a subagent, which keeps long output such as a wide search out of your main conversation.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Plan mode for every change, including a one-line fix.",
            "Direct coding at the start of a large migration, solving a problem you have not understood.",
            "Reading the whole codebase in the main conversation instead of using Explore or narrow questions.",
            "Staying in plan mode after the plan is approved.",
            "An unscoped investigate request.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A developer asks Claude to migrate an app from one HTTP library to another. Claude starts editing files at once. Twenty files in, it becomes clear that two modules use interceptors that the new library handles differently, and the half-done change has to be reverted.",
            "A better start is plan mode: read the call sites, list what differs between the libraries, and propose an order of changes with a risk list. Approving the plan exits plan mode, and Claude carries out the steps, checking against the plan. For the same developer's next task, a typo in an error message, the plan would be overhead, and a direct request is correct.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Subagents and context isolation (1.2, 2.3) explain why Explore keeps discovery out of the main context, and 2.5 covers the narrow exploration with Grep and Read. 3.5 covers refining a result with examples and tests once the approach is chosen, and 3.6 covers non-interactive runs, where nobody approves a plan.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Run the same two tasks twice, once with a plan and once directly, and write down when each approach paid off.",
      minutes: 45,
      outcomes: [
        "Start a session in plan mode and approve a plan",
        "Judge a task by scope and uncertainty",
        "Use a subagent to keep discovery out of the main context",
      ],
      steps: [
        {
          action:
            "Pick two tasks in a small repository: a one-line fix you can describe in a sentence, and a change over several files, such as renaming a concept used in many places. Write down your expected outcome for each.",
          why: "You decide beforehand what kind of task each one is.",
          expected: "A short note with the two tasks and a guess about which one needs a plan.",
          hint: "Judge by scope: how many files change, and whether the approach is clear.",
        },
        {
          action:
            "Start with claude --permission-mode plan. Ask for the multi-file change. Let Claude explore and write a plan. Check that no file changed, and open the plan in your editor with Ctrl+G.",
          why: "Plan mode holds back file-tool edits until you approve.",
          expected: "A plan that lists files and steps, and a clean git status.",
          hint: "If a file changed, check the status bar to see which mode you were in. A shell command run during planning can also change files.",
        },
        {
          action:
            "Edit one step of the plan, approve it, and let Claude implement it while it verifies against the plan. Run the tests.",
          why: "Plan mode is the first half. The implementation happens outside it.",
          expected:
            "Claude edits the files in the order of your plan, and the tests pass or show clear failures.",
          hint: "If it does not leave plan mode, press Shift+Tab until the status bar no longer shows it.",
        },
        {
          action:
            "Run the one-line fix twice in fresh sessions: once in plan mode and once directly. Compare time and the number of turns.",
          why: "This shows the overhead that makes always plan a poor rule.",
          expected: "Both give the same diff, and the plan run takes extra steps.",
          hint: "Keep the prompt identical for both runs.",
        },
        {
          action:
            'Ask in a new session: "Use a subagent to investigate how errors are logged in this repo." Then ask the same in the main conversation and compare /context after each.',
          why: "A subagent returns a summary and keeps file reads out of your context.",
          expected: "The subagent run uses less main context for the same answer.",
          hint: "Add a scope to the question. An unscoped one reads far more files than needed.",
        },
      ],
    },
  },
  "3.5": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Iterative refinement means improving a result in rounds instead of expecting it to be right at the first try. The question in every round is what kind of input moves the result closest to what you want. The docs give four answers that the exam keeps coming back to: examples, a check Claude can run, an interview before the work, and specific context in the prompt.",
            "Which one to pick depends on what is going wrong. Inconsistent output points to examples. Wrong code that looks done points to a check. A large or new feature with open questions points to an interview. A result in the wrong place or style points to missing context.",
          ],
        },
        {
          heading: "Examples when prose is read in different ways",
          paragraphs: [
            "The prompting guide calls examples one of the most reliable ways to steer the format, tone and structure of Claude's output. A few well-chosen examples, also called few-shot or multishot prompting, improve accuracy and consistency. It asks for examples that are relevant to your real use case, diverse enough that Claude does not pick up an unintended pattern, and structured, wrapped in example tags so Claude can tell them from instructions. It suggests three to five examples for best results.",
            "The practical rule: when your description of a transformation is understood in different ways, more prose rarely helps. Replace it with two or three input and output pairs that include the hard case, such as an empty field or an unusual format. Diverse matters because identical examples teach the model that every input looks the same.",
          ],
        },
        {
          heading: "A check Claude can run",
          paragraphs: [
            "The best-practices page says to give Claude a check to run: something that comes back pass or fail, such as tests, a build or a screenshot next to the mockup. Claude stops when the work looks done, and without a check, looks done is the only signal. With a check that returns pass or fail, Claude runs it, reads the result and iterates until it passes. The page lists a test suite, a build exit code, a linter, or a script that compares output with a fixture as checks.",
            "In practice you provide the test cases in the prompt, for example valid and invalid addresses for a validation function, and ask Claude to run the tests after implementing. If tests fail, share the failure output and iterate.",
            "How strongly the check gates the end depends on the setup. One prompt can say run the check and iterate. A goal condition keeps a session going until it resolves. A Stop hook runs a script and sends Claude back to work until it passes. Claude Code enforces it, with exceptions such as a cap of eight blocks in a row. A reviewer that did not write the code, such as /code-review in a fresh subagent, can also check the result. The docs recommend asking for evidence, such as test output, instead of a claim of success.",
          ],
        },
        {
          heading: "An interview for large or unfamiliar work",
          paragraphs: [
            "When you do not know exactly what you want yet, the docs suggest asking Claude to interview you. It asks multiple-choice questions about the parts you have not pinned down, such as edge cases and what is out of scope, until the answers add up to a written spec. The docs then suggest starting a fresh session to build from it, so the build begins with a clean context and a written definition of done.",
            "The spec is also what a reviewer checks the work against later. The interview is the right choice when you do not yet know what you want in detail, which is different from a check, which needs a known goal.",
          ],
        },
        {
          heading: "Specific context in the prompt",
          paragraphs: [
            "A specific prompt gives Claude information it cannot find in the code. The docs suggest naming the file, describing the symptom and saying what fixed looks like, ideally with a failing test that reproduces the problem first. Reference existing patterns, such as an existing widget to copy the structure from, and say which of two reasonable approaches you prefer. If you already have what Claude needs, hand it over: a file with @, a screenshot, or command output piped in.",
            "The docs add that vague prompts have their place when you are exploring and can afford to course-correct.",
          ],
        },
        {
          heading: "Several problems at once, or one after another",
          paragraphs: [
            "When fixes interact, for example a formatting rule that changes how a validation message is built, give them together in one message. If you send them separately, each fix can undo the previous one. Problems that are independent can be handled in turn. The study note states this rule, and it is an exam favourite, but the cached docs do not state it in these words.",
            "Correct early. The docs say to stop Claude with Esc as soon as it goes off track. If you have corrected the same thing twice and it is still wrong, the conversation already holds two failed attempts for Claude to re-read. Run /clear and start again with a better prompt that includes what you learned.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Rewriting the same description in longer and longer prose when the output stays inconsistent.",
            "Examples that are all alike, or only the easy case.",
            "Implementing first and finding the edge cases in production.",
            "Fixing interacting problems in separate rounds.",
            "Correcting the same mistake a third time in a cluttered session.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team wants Claude to convert free-text delivery notes into a fixed record. They describe the rules in a long paragraph. Results vary: dates sometimes come out in two formats, and an empty note sometimes yields a made-up value. Every new paragraph fixes one case and breaks another.",
            "A better round adds four input and output pairs: a normal note, a note with a different date format, an empty note that returns an empty record, and a note with two items. It also adds a small test script with these pairs, and Claude runs it after each change. The description gets shorter, the examples carry the rules, and the check shows when something regresses.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "3.4 covers choosing between planning and direct execution, and the interview is a way of doing the planning. In D4 you will meet few-shot examples again as a prompting tool, and in D5 context management explains why long, corrected sessions degrade. Hooks (1.5) make a check mandatory.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Improve one unreliable task in rounds, and learn which kind of input fixed which kind of failure.",
      minutes: 40,
      outcomes: [
        "Replace a long description with diverse examples",
        "Add a check that Claude runs itself",
        "Use an interview to produce a spec before implementing",
      ],
      steps: [
        {
          action:
            "Pick a small transformation, such as turning messy contact lines into a fixed format. Describe it in a paragraph of prose and run it on ten test inputs that include an empty line and an odd format. Count the inconsistent results.",
          why: "You need a baseline that shows the prose-only result.",
          expected:
            "Several outputs differ from what you intended, and some differ from each other.",
          hint: "Keep the ten inputs in a file so every round uses the same ones.",
        },
        {
          action:
            "Shorten the description and add three input and output examples that cover the normal case, an odd format and an empty input. Run the ten inputs again.",
          why: "Examples steer format and edge cases more reliably than prose.",
          expected: "Fewer inconsistencies, especially in the cases that your examples cover.",
          hint: "If a case still fails, check whether your examples are too similar to each other.",
        },
        {
          action:
            "Write a script that compares the output for your ten inputs with the expected results and prints pass or fail. Ask Claude to implement the transformation as a function and to run the script until it passes.",
          why: "A check lets Claude iterate without you reading every result.",
          expected:
            "Claude runs the script, reads the failures and changes the code until it passes.",
          hint: "Ask for the script output as evidence at the end, not a statement that it works.",
        },
        {
          action:
            "Start a new session for a larger task, for example adding import from a second source. Use the interview prompt: a brief description, then ask Claude to interview you and write SPEC.md.",
          why: "An interview exposes edge cases and decisions before you build.",
          expected:
            "A spec with your decisions and out-of-scope items, and at least one question that you had not thought about.",
          hint: "Note which question changed your plan. That is the value of the interview.",
        },
        {
          action:
            "Create two requests that depend on each other, such as a new date format and a validation message that shows that date. Fix them in two separate messages, then in one message in a fresh run.",
          why: "Interacting fixes can undo each other when they are given one by one.",
          expected:
            "The separate version needs a third correction, and the combined message does not.",
          hint: "If both pass, make the dependency stronger so that one change touches the other's output.",
        },
      ],
    },
  },
  "3.6": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Claude Code can run without a person at the keyboard. The -p (or --print) flag runs it non-interactively, and the docs name CI jobs, git hooks and shell loops as the use. Claude Code exits with code 0 on success and non-zero when the run fails, so a script can branch on the exit status. A pipeline that starts claude without -p waits for interactive input and the job hangs.",
            "Around that core sit four things the exam tests: structured output, project context, permissions in a run with no human, and review design.",
          ],
        },
        {
          heading: "Structured output",
          paragraphs: [
            "--output-format takes text (the default), json, or stream-json. The json format returns a single object with a result field and metadata such as the session ID. To get output that matches a schema, combine --output-format json with --json-schema. The structured result is then in the structured_output field, and a tool such as jq can extract it. An invalid schema makes claude exit with an error. The format keyword is treated as an annotation and not enforced.",
            "This is why a pipeline should not parse free text with a regular expression. A schema with fields such as file, line, severity and message gives you objects you can turn into inline comments on a pull request. Note that the schema fixes the shape, and the model still decides the content, so validate values that matter.",
          ],
        },
        {
          heading: "Project context in a run without a session",
          paragraphs: [
            "The GitHub Actions page tells you to define standards in the CLAUDE.md in the repository root: code style, review criteria, project rules and preferred patterns. Claude follows them when it creates pull requests and answers requests. It also says to keep the file concise, because Claude reads it on every run.",
            "There is a trade-off with --bare. Bare mode skips auto-discovery of hooks, skills, custom commands, subagents, plugins, MCP servers, auto memory and CLAUDE.md. That gives the same result on every machine, since a teammate's local hook or a project MCP server will not run. The docs recommend it for scripted calls. But if you rely on CLAUDE.md for CI context, bare mode drops it, and you must pass what you need with flags such as --append-system-prompt, --settings or --mcp-config. Without --bare, a -p run in the repository also runs the hooks in .claude/settings.json and connects the servers in .mcp.json, even in a folder you have never trusted.",
          ],
        },
        {
          heading: "Permissions when nobody can approve",
          paragraphs: [
            "In a manual-mode -p run, a call that needs approval is denied unless something approves it, such as a PermissionRequest hook or --permission-prompt-tool. Several options decide what runs. --allowedTools lets Claude use the listed tools without prompting, for example Bash, Read and Edit to run tests and fix failures. --permission-mode sets a baseline: acceptEdits for writing files without prompts, dontAsk to deny everything that would prompt (useful for locked-down CI), or auto, where a classifier reviews the actions. --permission-prompts none tells Claude that nobody can approve and that it should not retry denied requests.",
            "The least-privilege choice is to list exactly the tools the job needs. A review job that only reads code needs Read and read-only commands, not Edit. The GitHub Actions page says to grant the workflow only the permissions it needs, to store keys as GitHub Secrets and never to commit them.",
            "Cost and runtime limits exist for print mode: --max-turns limits the agentic turns and exits with an error when reached, and --max-budget-usd stops the run when the estimated spend reaches the amount. The GitHub Actions page adds workflow timeouts and concurrency controls against runaway jobs.",
          ],
        },
        {
          heading: "Designing the review",
          paragraphs: [
            "The best-practices page says a fresh reviewer helps because it has not seen your reasoning. /code-review reviews the diff in a fresh subagent that has not seen your conversation, and a second session can review code it did not watch being written. So the review should be a separate instance from the one that wrote the code.",
            "The same page warns that a reviewer asked to find problems will always find something, and that fixing every finding leads to extra abstraction layers and tests for cases that cannot happen. Tell the reviewer to report only gaps that affect correctness and to skip style.",
            "For a pull request that gets new commits, a second run could repeat the first run's comments. A sensible design passes the earlier findings and asks for only new or unresolved issues. The cached docs do not describe this pattern, so treat it as design practice from the exam notes. Likewise, giving existing test files to a test-generation run so that it does not repeat covered scenarios is practice, not a documented feature.",
            "In GitHub Actions, a workflow that provides a prompt input runs in automation mode without waiting for a mention. Results go to the run log unless the prompt directs Claude to post, and it needs a tool that can post. A run is checked for who triggered it: the user needs write access, and bot actors are rejected unless you list them in allowed_bots.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Starting claude in a pipeline without -p.",
            "Parsing review prose with a regular expression.",
            "The session that wrote the code also reviewing it.",
            "Re-running a review on new commits with no memory of the earlier findings.",
            "Broad permissions or an unlimited run for an unattended job.",
            "Using --bare and then expecting the repository's CLAUDE.md to apply.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team adds a review step to its pipeline: claude with a review prompt, output posted as a PR comment. The job sometimes hangs, the comment is a wall of text that nobody reads, and after each push the same remarks come back.",
            "The fix has four parts. Add -p so the run is non-interactive. Use --output-format json with a schema for file, line and message, and post each finding as an inline comment. Run the review as its own job, so the reviewer is not the instance that wrote the code. On later pushes, pass the earlier findings and ask for new or still-open issues. Also set --max-turns and a narrow --allowedTools list.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "3.1 and 3.3 determine what context the CI run gets, and 1.5 hooks can enforce rules in it. 4.3 covers structured output and schemas more broadly, and 4.5 covers batch work. Multi-instance review (4.6) is the design behind the fresh reviewer.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a small non-interactive review script that returns structured findings, runs with limited permissions, and reviews with a fresh instance.",
      minutes: 45,
      outcomes: [
        "Run Claude Code with -p and read its exit status",
        "Get schema-shaped JSON and extract it with jq",
        "Limit permissions, turns and spend for an unattended run",
      ],
      steps: [
        {
          action:
            "In a test repository make a change with an obvious bug. Run claude -p with a short review prompt on the diff, piped in from git diff. Print the exit status.",
          why: "This is the basic non-interactive call.",
          expected: "The review is printed as text and the exit status is 0.",
          hint: "Run the same command without -p once to see why a pipeline must not do that.",
        },
        {
          action:
            "Add --output-format json and --json-schema for an object with a findings array of file, line and message. Extract structured_output with jq.",
          why: "A pipeline needs data that it can parse, not prose.",
          expected: "A JSON array of findings that you can loop over.",
          hint: "If the schema is rejected, validate it with a JSON Schema checker first.",
        },
        {
          action:
            "Write a small shell loop that prints each finding as file:line message, like an inline comment would.",
          why: "This is the step that turns structure into the result a pipeline posts.",
          expected: "One line per finding.",
          hint: "Do not post anything real. Printing is enough for the exercise.",
        },
        {
          action:
            'Restrict the run: --allowedTools "Read" and --max-turns 5, and try a prompt that tempts it to edit a file. Then add --max-budget-usd with a small value.',
          why: "Unattended runs need least privilege and hard limits.",
          expected:
            "No edit happens, a denial is reported or Claude explains that it cannot, and the run stops at the limits.",
          hint: "Use --output-format stream-json to see denial messages.",
        },
        {
          action:
            "Run the same review with and without --bare in a repository that has a CLAUDE.md with a review criterion. Then make a second change and run the review again, once with the first findings in the prompt and once without.",
          why: "Bare mode skips CLAUDE.md, and a review without memory repeats itself.",
          expected:
            "The criterion applies only without --bare (unless you pass it with a flag), and the run with the earlier findings reports fewer repeats.",
          hint: "Write down which of the two effects is documented and which is your own design.",
        },
      ],
    },
  },
};
