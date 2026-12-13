import type { TopicExtras } from "../../types";

const CHECKED = "2026-10-20";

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
            "The practical test is who needs the rule. A team convention belongs in the project file, because a teammate never receives your user-level file. A symptom the docs hint at: a new teammate who does not get an instruction often had it only in their own user file. A sandbox URL or personal test data belongs in CLAUDE.local.md. Managed policy files cannot be excluded by individual settings, so organization rules always apply.",
          ],
        },
        {
          heading: "How the files are loaded",
          paragraphs: [
            "Claude Code loads CLAUDE.md and CLAUDE.local.md from your working directory and every directory above it. Started in foo/bar/, it loads foo/bar/CLAUDE.md and foo/CLAUDE.md. All files are concatenated into context instead of overriding each other. They are ordered from the filesystem root down to the working directory, so instructions closer to where you launched are read last. Inside one directory, CLAUDE.local.md comes after CLAUDE.md.",
            "Files in subdirectories below the working directory are not loaded at launch. Claude Code loads each one when Claude reads, writes or edits a file in that subdirectory. That is why a nested CLAUDE.md does not show up in the list of memory files at launch. In a large monorepo, the claudeMdExcludes setting skips ancestor files that are not relevant to you. It matches absolute paths with glob patterns and can be set at any settings layer.",
            "By default the --add-dir flag does not load CLAUDE.md files from the extra directory. Setting the environment variable CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1 makes it load them.",
          ],
        },
        {
          heading: "Keeping files modular: imports and rules",
          paragraphs: [
            "A CLAUDE.md can import other files with @path/to/file. Imports are expanded and loaded into context at launch together with the file that references them. Relative paths resolve relative to the file that contains the import, not the working directory. Imports can import further files up to a depth of four hops. Import parsing skips code spans and fenced code blocks, so wrapping a path in backticks mentions it without importing it.",
            "For larger projects, put topic files under .claude/rules/. All .md files there are found recursively. A rule without a paths field loads at launch like CLAUDE.md. A rule with paths in its frontmatter, for example src/api/**/*.ts, loads only when Claude works with a matching file. That is the way to keep instructions that matter for part of the codebase out of the context the rest of the time.",
            "A point that is easy to get wrong: imports help with organization but do not reduce context, because imported files also load at launch. Path-scoped rules do reduce it. The docs recommend under 200 lines per CLAUDE.md, because longer files use more context and reduce adherence. Block-level HTML comments are stripped before the content reaches Claude, so you can leave notes for maintainers without spending context.",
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
            'The docs suggest this order. Run /context and check the list of memory files to see whether the file loaded at launch. If it is missing there, Claude cannot see it. Remember that a nested file will not be listed at launch. Check that the file is in a location that loads for your session. Make the instruction more specific: "Use 2-space indentation" works better than "format code nicely". Look for conflicting instructions across files, because Claude may pick one arbitrarily. Use /memory to open and edit the files, and the InstructionsLoaded hook to log which files load, when and why.',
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
            "Create a folder with a git repository, a src/ subfolder and a CLAUDE.md in the root with two project rules. Start Claude Code there and run /context.",
          why: "You see what loads at launch and where it is listed.",
          expected: "The root CLAUDE.md appears under the memory files.",
          hint: "If it is missing, check the file name and that you started Claude Code in the folder, not above it.",
        },
        {
          action:
            "Add src/CLAUDE.md with one rule. Run /context again, then ask Claude to read a file in src/ and run /context a third time.",
          why: "Files in subdirectories load on demand, not at launch.",
          expected:
            "The nested file is not listed at first and appears after Claude touched a file in src/.",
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
};
