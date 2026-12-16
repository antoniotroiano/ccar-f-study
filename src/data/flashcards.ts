/* Cards of the flashcards screen: plain facts only, each with the file of the docs cache it was checked against.
   Written by AI from the public docs, not from the Exam Guide. Never change an id once it is published. */
import type { Flashcard } from "../types";

const TOOL_USE = "platform.claude.com_agents-and-tools_tool-use_how-tool-use-works.md";
const DEFINE_TOOLS = "platform.claude.com_agents-and-tools_tool-use_define-tools.md";
const HANDLE_CALLS = "platform.claude.com_agents-and-tools_tool-use_handle-tool-calls.md";
const BATCH = "platform.claude.com_build-with-claude_batch-processing.md";
const CONTEXT = "platform.claude.com_build-with-claude_context-windows.md";
const AGENT_LOOP = "code.claude.com_agent-sdk_agent-loop.md";
const HOOKS = "code.claude.com_hooks.md";
const MCP = "code.claude.com_mcp.md";
const MEMORY = "code.claude.com_memory.md";
const PERMISSIONS = "code.claude.com_permissions.md";
const SKILLS = "code.claude.com_skills.md";
const SUBAGENTS = "code.claude.com_sub-agents.md";

export const FLASHCARDS: Flashcard[] = [
  // D1 Agentic Architecture & Orchestration
  {
    id: "fc-d1-001",
    domain: "D1",
    taskId: "1.1",
    front: "Which stop_reason keeps the tool-use loop running, and which values end it?",
    back: "Keep going on tool_use. The loop ends on end_turn, max_tokens, stop_sequence or refusal.",
    source: TOOL_USE,
  },
  {
    id: "fc-d1-002",
    domain: "D1",
    taskId: "1.1",
    front: "What does stop_reason pause_turn mean and what do you do?",
    back: "The server-side tool loop hit its iteration limit and the work is not finished. Re-send the conversation, including the paused response, so the model continues.",
    source: TOOL_USE,
  },
  {
    id: "fc-d1-003",
    domain: "D1",
    taskId: "1.1",
    front:
      "Which two ResultMessage subtypes does the Agent SDK return when a turn or budget limit is hit?",
    back: "error_max_turns and error_max_budget_usd. A finished task has the subtype success.",
    source: AGENT_LOOP,
  },
  {
    id: "fc-d1-004",
    domain: "D1",
    taskId: "1.5",
    front: "Which hook event fires before a tool call runs and can block it?",
    back: "PreToolUse. PostToolUse fires after a successful call, PostToolUseFailure after a failed one.",
    source: HOOKS,
  },
  {
    id: "fc-d1-005",
    domain: "D1",
    taskId: "1.5",
    front: "What does a command hook that exits with code 2 do?",
    back: "It is a blocking error, and its stderr is the reason. Any other non-zero exit code is a non-blocking error.",
    source: HOOKS,
  },
  {
    id: "fc-d1-006",
    domain: "D1",
    taskId: "1.7",
    front: "Name the five matcher values of the SessionStart hook.",
    back: "startup, resume, clear, compact and fork.",
    source: HOOKS,
  },
  {
    id: "fc-d1-007",
    domain: "D1",
    taskId: "1.7",
    front: "How do you resume a session as a new branch instead of continuing the original?",
    back: "CLI: claude --resume <id> --fork-session. Agent SDK: the option fork_session (Python) or forkSession (TypeScript).",
    source: "code.claude.com_cli-reference.md",
  },

  // D2 Tool Design & MCP Integration
  {
    id: "fc-d2-001",
    domain: "D2",
    taskId: "2.3",
    front: "Name the four tool_choice options.",
    back: "auto (default with tools), any, tool and none (default without tools).",
    source: DEFINE_TOOLS,
  },
  {
    id: "fc-d2-002",
    domain: "D2",
    taskId: "2.3",
    front: "What is the difference between tool_choice any and tool?",
    back: "any: Claude must call one of the provided tools, its choice. tool: Claude must call the named tool.",
    source: DEFINE_TOOLS,
  },
  {
    id: "fc-d2-003",
    domain: "D2",
    taskId: "2.3",
    front: "What do you lose in the reply with tool_choice any or tool?",
    back: "The API makes the response start with a tool call, so there is no natural-language text before the tool_use blocks, even if you ask for it.",
    source: DEFINE_TOOLS,
  },
  {
    id: "fc-d2-004",
    domain: "D2",
    taskId: "2.2",
    front: "Which field marks a failed tool run in a tool_result block of the Messages API?",
    back: "is_error: true (optional), next to tool_use_id and the content.",
    source: HANDLE_CALLS,
  },
  {
    id: "fc-d2-005",
    domain: "D2",
    taskId: "2.2",
    front: "Which field marks a tool error in an MCP tool result?",
    back: "isError: true.",
    source: "modelcontextprotocol.io_specification_2026-07-28_server_tools.md",
  },
  {
    id: "fc-d2-006",
    domain: "D2",
    taskId: "2.4",
    front: "Name the three MCP installation scopes in Claude Code.",
    back: "Local (this project, private, in ~/.claude.json), project (shared through version control, in .mcp.json) and user (all your projects, in ~/.claude.json).",
    source: MCP,
  },
  {
    id: "fc-d2-007",
    domain: "D2",
    taskId: "2.4",
    front: "How are MCP tools named in the Agent SDK?",
    back: "mcp__<server-name>__<tool-name>.",
    source: "code.claude.com_agent-sdk_mcp.md",
  },

  // D3 Claude Code Configuration & Workflows
  {
    id: "fc-d3-001",
    domain: "D3",
    taskId: "3.1",
    front: "Where do user, project and local CLAUDE.md instructions live?",
    back: "User: ~/.claude/CLAUDE.md. Project: ./CLAUDE.md or ./.claude/CLAUDE.md. Local: ./CLAUDE.local.md.",
    source: MEMORY,
  },
  {
    id: "fc-d3-002",
    domain: "D3",
    taskId: "3.1",
    front:
      "Which file holds private per-project instructions, and what should you do with it in git?",
    back: "CLAUDE.local.md at the project root. Add it to .gitignore.",
    source: MEMORY,
  },
  {
    id: "fc-d3-003",
    domain: "D3",
    taskId: "3.3",
    front: "Which frontmatter key limits a rule or skill to certain files?",
    back: "paths, with glob patterns. For rules it sits in files under .claude/rules/.",
    source: MEMORY,
  },
  {
    id: "fc-d3-004",
    domain: "D3",
    taskId: "3.2",
    front: "Which skill frontmatter field stops Claude from loading the skill by itself?",
    back: "disable-model-invocation: true. The skill then runs only when you call it with /name.",
    source: SKILLS,
  },
  {
    id: "fc-d3-005",
    domain: "D3",
    taskId: "3.2",
    front: "Which skill frontmatter setting runs a skill in a forked subagent context?",
    back: "context: fork.",
    source: SKILLS,
  },
  {
    id: "fc-d3-006",
    domain: "D3",
    taskId: "3.4",
    front: "Name the six Claude Code permission modes.",
    back: "default, acceptEdits, plan, auto, dontAsk and bypassPermissions.",
    source: PERMISSIONS,
  },
  {
    id: "fc-d3-007",
    domain: "D3",
    taskId: "3.6",
    front: "Name the three --output-format values of claude -p.",
    back: "text (default), json and stream-json.",
    source: "code.claude.com_headless.md",
  },

  // D4 Prompt Engineering & Structured Output
  {
    id: "fc-d4-001",
    domain: "D4",
    taskId: "4.5",
    front: "How much cheaper is the Message Batches API than standard prices?",
    back: "50% of the standard API price, for input and output tokens.",
    source: BATCH,
  },
  {
    id: "fc-d4-002",
    domain: "D4",
    taskId: "4.5",
    front: "What are the size limits of one message batch?",
    back: "100,000 requests or 256 MB, whichever is reached first.",
    source: BATCH,
  },
  {
    id: "fc-d4-003",
    domain: "D4",
    taskId: "4.5",
    front: "How long can a batch take before it expires?",
    back: "24 hours. Most batches finish within 1 hour.",
    source: BATCH,
  },
  {
    id: "fc-d4-004",
    domain: "D4",
    taskId: "4.5",
    front: "Name the four result types of a batch request.",
    back: "succeeded, errored, canceled and expired. Only succeeded requests are billed.",
    source: BATCH,
  },
  {
    id: "fc-d4-005",
    domain: "D4",
    taskId: "4.3",
    front: "Which setting on a tool definition validates the tool input against its schema?",
    back: "strict: true. With tool_choice any it guarantees both a tool call and schema-valid input.",
    source: DEFINE_TOOLS,
  },

  // D5 Context Management & Reliability
  {
    id: "fc-d5-001",
    domain: "D5",
    taskId: "5.1",
    front: "What is context rot?",
    back: "As the token count grows, accuracy and recall degrade. So curating what is in context matters as much as its size.",
    source: CONTEXT,
  },
  {
    id: "fc-d5-002",
    domain: "D5",
    taskId: "5.1",
    front:
      "Which strategy do the docs call primary for long-running conversations and agent workflows?",
    back: "Server-side compaction.",
    source: CONTEXT,
  },
  {
    id: "fc-d5-003",
    domain: "D5",
    taskId: "5.1",
    front: "How do you notice automatic compaction in the Agent SDK stream?",
    back: "A system message with the subtype compact_boundary.",
    source: AGENT_LOOP,
  },
  {
    id: "fc-d5-004",
    domain: "D5",
    front: "What happens to the project-root CLAUDE.md after /compact?",
    back: "Claude re-reads it from disk and injects it again. Nested CLAUDE.md files and rules with paths load again on demand.",
    source: MEMORY,
  },
  {
    id: "fc-d5-005",
    domain: "D5",
    front: "What happens when a subagent reaches its maxTurns limit?",
    back: "Claude Code returns its output marked as partial, and Claude can resume the subagent to continue.",
    source: SUBAGENTS,
  },
  {
    id: "fc-d5-006",
    domain: "D5",
    front: "Which CLI flag stops a run at a spend limit, and where does it work?",
    back: "--max-budget-usd, in print mode only. The check uses a client-side cost estimate.",
    source: "code.claude.com_cli-reference.md",
  },
];
