/* Terms of the glossary: one concept per entry, each with the file of the docs cache it was written from.
   Written by AI from the public docs, not from the Exam Guide. Never change an id once it is published. */
import type { GlossaryTerm } from "../types";

const TOOL_USE = "platform.claude.com_agents-and-tools_tool-use_how-tool-use-works.md";
const DEFINE_TOOLS = "platform.claude.com_agents-and-tools_tool-use_define-tools.md";
const HANDLE_CALLS = "platform.claude.com_agents-and-tools_tool-use_handle-tool-calls.md";
const PARALLEL_TOOLS = "platform.claude.com_agents-and-tools_tool-use_parallel-tool-use.md";
const STRICT_TOOLS = "platform.claude.com_agents-and-tools_tool-use_strict-tool-use.md";
const TOOL_CONTEXT = "platform.claude.com_agents-and-tools_tool-use_manage-tool-context.md";
const BATCH = "platform.claude.com_build-with-claude_batch-processing.md";
const CONTEXT = "platform.claude.com_build-with-claude_context-windows.md";
const PROMPTING =
  "platform.claude.com_build-with-claude_prompt-engineering_claude-prompting-best-practices.md";
const MCP_TOOLS_SPEC = "modelcontextprotocol.io_specification_2026-07-28_server_tools.md";
const MCP_RESOURCES_SPEC = "modelcontextprotocol.io_specification_2026-07-28_server_resources.md";
const AGENT_LOOP = "code.claude.com_agent-sdk_agent-loop.md";
const SDK_HOOKS = "code.claude.com_agent-sdk_hooks.md";
const SDK_PERMISSIONS = "code.claude.com_agent-sdk_permissions.md";
const SDK_SESSIONS = "code.claude.com_agent-sdk_sessions.md";
const SDK_STRUCTURED = "code.claude.com_agent-sdk_structured-outputs.md";
const SDK_SUBAGENTS = "code.claude.com_agent-sdk_subagents.md";
const BEST_PRACTICES = "code.claude.com_best-practices.md";
const COMMON_WORKFLOWS = "code.claude.com_common-workflows.md";
const GITHUB_ACTIONS = "code.claude.com_github-actions.md";
const HEADLESS = "code.claude.com_headless.md";
const MCP = "code.claude.com_mcp.md";
const MEMORY = "code.claude.com_memory.md";
const SKILLS = "code.claude.com_skills.md";
const SUBAGENTS = "code.claude.com_sub-agents.md";
const HOOKS = "code.claude.com_hooks.md";
const PERMISSIONS = "code.claude.com_permissions.md";
const PERMISSION_MODES = "code.claude.com_permission-modes.md";
const CLI = "code.claude.com_cli-reference.md";
const SDK_CUSTOM_TOOLS = "code.claude.com_agent-sdk_custom-tools.md";

export const GLOSSARY: GlossaryTerm[] = [
  // D1 Agentic Architecture & Orchestration
  {
    id: "gl-d1-001",
    domain: "D1",
    taskId: "1.1",
    term: "agentic loop",
    definition:
      "Cycle your application drives for client tools: send the request, run each tool Claude asks for, return the results and repeat while the response asks for more tools.",
    remember:
      "The model can't run your code: every client tool call is a round trip through your app.",
    example:
      'While stop_reason is "tool_use": execute the tools, send tool_result blocks, call the API again.',
    source: TOOL_USE,
  },
  {
    id: "gl-d1-002",
    domain: "D1",
    taskId: "1.1",
    term: "stop_reason",
    definition:
      'Response field that says why Claude stopped. The value "tool_use" means tools must run; any other value ends the client loop.',
    remember:
      "Loop on tool_use only; end_turn, max_tokens, stop_sequence and refusal all exit the loop.",
    source: TOOL_USE,
  },
  {
    id: "gl-d1-003",
    domain: "D1",
    taskId: "1.1",
    term: "pause_turn",
    definition:
      "Stop reason returned when the server-side tool loop hits its iteration limit while the model is still working.",
    remember:
      "Unlike end_turn the work isn't finished: re-send the conversation, including the paused response.",
    source: TOOL_USE,
  },
  {
    id: "gl-d1-004",
    domain: "D1",
    taskId: "1.1",
    term: "ResultMessage",
    definition:
      "Last message of an Agent SDK loop, carrying the final text, token usage, cost and session ID.",
    remember:
      "Check its subtype: success, or an error subtype such as error_max_turns when a limit was hit.",
    source: AGENT_LOOP,
  },
  {
    id: "gl-d1-005",
    domain: "D1",
    taskId: "1.2",
    term: "subagent",
    definition:
      "Helper agent with its own context window: verbose work such as a test run stays inside it, and only a summary returns to the main conversation.",
    remember:
      "Pick the main conversation instead for frequent back-and-forth or phases that share a lot of context.",
    example: "Research the auth, database and API modules in parallel, one helper per module.",
    source: SUBAGENTS,
  },
  {
    id: "gl-d1-006",
    domain: "D1",
    taskId: "1.3",
    term: "Agent tool",
    definition:
      "Built-in tool through which Claude spawns a subagent. Its prompt string is the only content the parent passes to a subagent that isn't a fork.",
    remember:
      "Put file paths, errors and decisions into that prompt: the subagent doesn't see the parent's history.",
    example: 'Detect a spawn by a tool_use block whose name is "Agent".',
    source: SDK_SUBAGENTS,
  },
  {
    id: "gl-d1-007",
    domain: "D1",
    taskId: "1.3",
    term: "AgentDefinition",
    definition:
      "Agent SDK object that defines a subagent in code; its required description says when Claude should use that subagent.",
    remember:
      "Claude delegates automatically by matching the task to each description, so make it clear and specific.",
    source: SDK_SUBAGENTS,
  },
  {
    id: "gl-d1-008",
    domain: "D1",
    taskId: "1.4",
    term: "Stop hook",
    definition:
      "Hook that runs your script when Claude tries to end its turn and sends Claude back to work while the script exits with code 2, up to a block limit.",
    remember:
      "Claude Code enforces a command hook; CLAUDE.md is a guideline Claude may decide does not apply.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d1-009",
    domain: "D1",
    taskId: "1.5",
    term: "PreToolUse",
    definition:
      "Hook event that fires before a tool call runs; the callback receives the tool input and can allow, deny or rewrite the call.",
    remember:
      'A "Write|Edit" matcher tests the tool name, so a Bash command writing the same file skips it.',
    source: SDK_HOOKS,
  },
  {
    id: "gl-d1-010",
    domain: "D1",
    taskId: "1.5",
    term: "permissionDecision",
    definition:
      'Field a PreToolUse hook returns to settle a tool call: "allow", "deny", "ask" or "defer", with an optional reason.',
    remember:
      'To change the arguments instead of blocking, return updatedInput together with "allow".',
    example:
      'Return "deny" with the reason "Cannot modify .env files" when the file path targets .env.',
    source: SDK_HOOKS,
  },
  {
    id: "gl-d1-011",
    domain: "D1",
    taskId: "1.6",
    term: "prompt chaining",
    definition:
      "Breaking a task into sequential API calls, useful when you need to inspect intermediate outputs or enforce a specific pipeline structure.",
    remember:
      "Adaptive thinking handles most multistep reasoning; chain only when you must see each step.",
    source: PROMPTING,
  },
  {
    id: "gl-d1-012",
    domain: "D1",
    taskId: "1.7",
    term: "resume",
    definition:
      "Session option that takes a specific session ID and picks up that session with its full context.",
    remember:
      "continue finds the most recent session in the directory; this one needs the ID you captured.",
    example: "Read session_id from the result message, then pass it in the next query() call.",
    source: SDK_SESSIONS,
  },
  {
    id: "gl-d1-013",
    domain: "D1",
    taskId: "1.7",
    term: "forkSession",
    definition:
      "Option that starts a new session with a copy of an existing session's history, leaving the original unchanged.",
    remember:
      "It branches the conversation, not the filesystem: file edits in the branch are real.",
    source: SDK_SESSIONS,
  },

  // 1.2
  {
    id: "gl-d1-014",
    domain: "D1",
    taskId: "1.2",
    term: "context isolation",
    definition:
      "Benefit of delegating to subagents: each runs in its own conversation, and its intermediate tool calls and results stay inside it; only its final message returns to the parent.",
    remember:
      "The parent receives the final report but may summarize it; to keep it verbatim, say so in the prompt or systemPrompt of the main query() call.",
    example:
      "A research-assistant subagent explores dozens of files, and the parent receives a concise summary, not every file it read.",
    source: SDK_SUBAGENTS,
  },
  {
    id: "gl-d1-015",
    domain: "D1",
    taskId: "1.2",
    term: "subagent orchestration",
    definition:
      "Ability of Claude's latest models to recognize when a task would benefit from delegating to specialized subagents and to do so proactively, without explicit instruction.",
    remember:
      "Watch for overuse: Claude Opus 4.6 might spawn subagents for code exploration when a direct grep call is faster and sufficient.",
    example:
      "Have the subagent tools available and described in the tool definitions, then let Claude delegate on its own.",
    source: PROMPTING,
  },
  {
    id: "gl-d1-016",
    domain: "D1",
    taskId: "1.2",
    term: "Workflow tool",
    definition:
      "Agent SDK tool for runs that coordinate dozens to hundreds of agents: it moves the orchestration into a script the runtime executes outside the conversation context.",
    remember:
      "Subagents suit a few delegated tasks per turn; this tool needs the TypeScript Agent SDK v0.3.149 or later.",
    example: "Include Workflow in allowedTools to auto-approve workflow runs.",
    source: SDK_SUBAGENTS,
  },

  // 1.4
  {
    id: "gl-d1-017",
    domain: "D1",
    taskId: "1.4",
    term: "deterministic instruction",
    definition:
      "Instruction you configure that Claude Code, the harness, has to execute every time, no matter what the model decided: for example a hook, a deny rule or a managed setting.",
    remember:
      "A prompt or agent hook asks another model to decide, so it isn't one; for real enforcement use a command, http or mcp_tool hook.",
    example:
      'A project rule that must always hold, such as "Never edit the generated client in src/gen/".',
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d1-018",
    domain: "D1",
    taskId: "1.4",
    term: "onFailure",
    definition:
      'Field on a command, http or mcp_tool hook that says whether the triggering action goes ahead when the hook itself fails. With "block", a failure does what exit code 2 does on that event, and on PermissionRequest it denies the request.',
    remember:
      "It has no effect on Stop, SubagentStop, TaskCompleted and TeammateIdle hooks, or on command hooks that run in the background (async or asyncRewake).",
    example:
      'With "block" on a PreToolUse hook for Bash whose script is missing, the call is blocked and the error says "failed; blocking because onFailure is "block"".',
    source: HOOKS,
  },
  {
    id: "gl-d1-019",
    domain: "D1",
    taskId: "1.4",
    term: "deferred tool call",
    definition:
      "A call that a PreToolUse hook pauses instead of allowing or denying it: the tool doesn't run, the turn ends, and the pending call stays in the transcript.",
    remember:
      'Claude Code honors "defer" only in non-interactive mode with -p and only when Claude makes a single tool call in the turn; otherwise it is ignored with a warning.',
    example:
      'The hook returns permissionDecision "defer", the turn ends with stop_reason "tool_deferred", and the app reads deferred_tool_use, asks in its own UI, then resumes with claude -p --resume <session-id>.',
    source: HOOKS,
  },

  // 1.6
  {
    id: "gl-d1-020",
    domain: "D1",
    taskId: "1.6",
    term: "adaptive thinking",
    definition:
      "Mode of Claude 4.6 and later models in which Claude decides when and how much to reason, based on the effort parameter and query complexity.",
    remember:
      "On Claude 4.7 and later models, budget_tokens returns a 400 error; set output_config.effort to control thinking depth instead.",
    example:
      'Set thinking: {type: "adaptive"} for multistep tool use, complex coding tasks and long-horizon agent loops.',
    source: PROMPTING,
  },
  {
    id: "gl-d1-021",
    domain: "D1",
    taskId: "1.6",
    term: "Plan subagent",
    definition:
      "Built-in agent Claude can use to design an implementation before editing: it has Bash and MCP tools but no Edit, Write or NotebookEdit, and inherits the parent conversation's model unless CLAUDE_CODE_SUBAGENT_MODEL is forced onto every subagent.",
    remember:
      "It can finish without giving Claude an ID to resume it with, so use general-purpose or a custom subagent for work you'll continue later.",
    example:
      "CLAUDE_CODE_DISABLE_EXPLORE_PLAN_AGENTS=1 (v2.1.198 or later) removes it and Explore; Claude then reads and explores files directly.",
    source: SUBAGENTS,
  },
  {
    id: "gl-d1-022",
    domain: "D1",
    taskId: "1.6",
    term: "state tracking",
    definition:
      "Saving the state of a long task so Claude can continue it with a fresh context window: structured formats such as tests.json for test status, freeform progress notes, and git as a log with checkpoints that can be restored.",
    remember:
      "When a context window is cleared, a brand new window can in some cases beat compaction, because Claude is very good at discovering state from the local filesystem.",
    example: 'Start the new window with "Review progress.txt, tests.json, and the git logs."',
    source: PROMPTING,
  },

  // 1.3
  {
    id: "gl-d1-023",
    domain: "D1",
    taskId: "1.3",
    term: "parent_tool_use_id",
    definition:
      "Field on streamed assistant and user messages that says which subagent or forked-skill run a message belongs to; messages from the main conversation carry null in it.",
    remember:
      "A forked skill you start by passing /<skill-name> as the prompt has no tool call, so its messages carry a value starting with forked-command- and arrive after it finishes.",
    example:
      "Messages that carry the ID of an Agent tool_use block come from the subagent that call started, while it works.",
    source: HEADLESS,
  },
  {
    id: "gl-d1-024",
    domain: "D1",
    taskId: "1.3",
    term: "forked subagent",
    definition:
      "Subagent that inherits the entire conversation so far, with the parent's system prompt, tools and model, instead of starting fresh; only its final result comes back to the parent.",
    remember:
      "Its first request reuses the parent's prompt cache, so it costs less than a fresh subagent for tasks that need the same context; it can't spawn further forks.",
    example:
      "/subtask draft unit tests for the parser changes so far starts one in the background while you keep working.",
    source: SUBAGENTS,
  },

  // 1.5
  {
    id: "gl-d1-025",
    domain: "D1",
    taskId: "1.5",
    term: "updatedToolOutput",
    definition:
      "PostToolUse hook output field that replaces the tool's output before it is sent to Claude, for built-in and MCP tools; the value must match the tool's output shape.",
    remember:
      "It only changes what Claude sees: the tool has already run, so files written or commands executed have taken effect; use PreToolUse to prevent a call.",
    example:
      'Replace a Bash result with stdout "[redacted]", keeping the stderr, interrupted and isImage fields of its output shape.',
    source: HOOKS,
  },
  {
    id: "gl-d1-026",
    domain: "D1",
    taskId: "1.5",
    term: "additionalContext",
    definition:
      "Hook output field that passes a string into Claude's context window: Claude Code wraps it in a system reminder at the point where the hook fired, and it doesn't appear as a chat message.",
    remember:
      "Write it as factual statements, not system commands: text framed as out-of-band instructions can trigger Claude's prompt-injection defenses.",
    example:
      'A PostToolUse hook returns "This file is generated. Edit src/schema.ts and run bun generate instead."',
    source: HOOKS,
  },

  // 1.7
  {
    id: "gl-d1-027",
    domain: "D1",
    taskId: "1.7",
    term: "continue",
    definition:
      "Agent SDK session option that picks up the most recent session in the current directory and adds to it, with no session ID to track.",
    remember:
      "TypeScript passes continue: true on each later query() call; Python uses continue_conversation=True, or ClaudeSDKClient for multi-turn chat in one process.",
    example: "After a process restart, pick up where you left off without having stored an ID.",
    source: SDK_SESSIONS,
  },
  {
    id: "gl-d1-028",
    domain: "D1",
    taskId: "1.7",
    term: "session store",
    definition:
      "Adapter you attach so the Agent SDK mirrors session transcripts to your own backend.",
    remember:
      "Its lookup key derives from the working directory, so resume from a cwd matching the original run's.",
    example: "Attach it through the sessionStore or session_store option, depending on the SDK.",
    source: SDK_SESSIONS,
  },

  // D2 Tool Design & MCP Integration
  {
    id: "gl-d2-001",
    domain: "D2",
    taskId: "2.1",
    term: "tool description",
    definition:
      "Plain-text part of a tool definition that explains what the tool does, when to use it and when not, what each parameter means, and its limits.",
    remember:
      "By far the most important factor in tool performance: aim for at least 3 to 4 sentences.",
    source: DEFINE_TOOLS,
  },
  {
    id: "gl-d2-002",
    domain: "D2",
    taskId: "2.1",
    term: "input_examples",
    definition:
      "Optional tool-definition field holding example input objects, each valid against the tool's input_schema.",
    remember: "Use it for complex or format-sensitive inputs; clear descriptions still come first.",
    source: DEFINE_TOOLS,
  },
  {
    id: "gl-d2-003",
    domain: "D2",
    taskId: "2.2",
    term: "is_error",
    definition:
      "Optional flag on a tool_result block of the Messages API, set to true when the tool run failed.",
    remember:
      'Pair it with an instructive message: what went wrong and what to try next, not just "failed".',
    example: 'Content "Rate limit exceeded. Retry after 60 seconds." with the flag set to true.',
    source: HANDLE_CALLS,
  },
  {
    id: "gl-d2-004",
    domain: "D2",
    taskId: "2.2",
    term: "isError",
    definition:
      "Flag in an MCP tool result that reports a tool execution error, such as an API failure, invalid input or a business logic error.",
    remember:
      "These errors go to the model so it can self-correct; malformed requests get JSON-RPC errors instead.",
    source: MCP_TOOLS_SPEC,
  },
  {
    id: "gl-d2-005",
    domain: "D2",
    taskId: "2.2",
    term: "Protocol Errors",
    definition:
      "Standard JSON-RPC errors for problems with the request itself: an unknown tool, a malformed request or a server error.",
    remember:
      "Models are less likely to fix these than tool execution errors reported in the tool result.",
    source: MCP_TOOLS_SPEC,
  },
  {
    id: "gl-d2-006",
    domain: "D2",
    taskId: "2.3",
    term: "tool_choice",
    definition:
      "Request parameter with four options: auto (default with tools), any (must use some tool), tool (must use the named tool) and none.",
    remember:
      "With any or tool the API makes the response start with a tool call, so Claude writes no text before the tool_use block.",
    source: DEFINE_TOOLS,
  },
  {
    id: "gl-d2-007",
    domain: "D2",
    taskId: "2.3",
    term: "disable_parallel_tool_use",
    definition:
      "Setting inside the tool_choice object that turns off parallel tool calls; with type auto, Claude calls at most one tool per response.",
    remember: "It is not a top-level request parameter, and parallel tool use is on by default.",
    source: PARALLEL_TOOLS,
  },
  {
    id: "gl-d2-008",
    domain: "D2",
    taskId: "2.3",
    term: "allowedTools",
    definition:
      "Agent SDK option (allowed_tools in Python) that adds allow rules, so the listed tools are auto-approved.",
    remember:
      "It hides no other tool; a bare name in disallowedTools removes that tool from the request.",
    example:
      'With ["Read", "Grep"], other tools still exist and fall through to the permission mode.',
    source: SDK_PERMISSIONS,
  },
  {
    id: "gl-d2-009",
    domain: "D2",
    taskId: "2.4",
    term: ".mcp.json",
    definition:
      "File at the project root that stores project-scoped MCP servers, so the team shares them through version control.",
    remember:
      "Local and user scope live in ~/.claude.json; interactive sessions ask for approval before using these servers, claude -p and SDK sessions load them without asking.",
    example:
      'Write "${API_KEY}" or "${VAR:-default}" in an entry, so the value comes from each machine.',
    source: MCP,
  },
  {
    id: "gl-d2-010",
    domain: "D2",
    taskId: "2.4",
    term: "tool search",
    definition:
      "Claude Code feature that defers MCP tool definitions until Claude needs them; only tool names and server instructions load at session start.",
    remember: "It keeps context use low as servers grow; there is no fixed per-server tool cap.",
    source: MCP,
  },
  {
    id: "gl-d2-011",
    domain: "D2",
    taskId: "2.4",
    term: "MCP resources",
    definition:
      "Data a server shares as context for the model, such as files or database schemas, each identified by a URI and listed with resources/list.",
    remember:
      "They are application-driven: the host application decides how to bring them into context.",
    source: MCP_RESOURCES_SPEC,
  },
  {
    id: "gl-d2-012",
    domain: "D2",
    taskId: "2.5",
    term: "Grep",
    definition: "Built-in search tool that looks through file contents with regular expressions.",
    remember: "Glob finds files by name pattern; this one searches what is inside them.",
    source: AGENT_LOOP,
  },

  // 2.5 (had 1 term)
  {
    id: "gl-d2-013",
    domain: "D2",
    taskId: "2.5",
    term: "Glob",
    definition:
      "Built-in search tool of Claude Code and the Agent SDK that finds files by pattern.",
    remember:
      "It is read-only, so the SDK can run several such calls from one turn concurrently; Edit, Write and Bash run sequentially.",
    example:
      'A quick question such as "what files are here?" can take one or two turns calling it, then one turn with the results.',
    source: AGENT_LOOP,
  },
  {
    id: "gl-d2-014",
    domain: "D2",
    taskId: "2.5",
    term: "Edit",
    definition:
      "Built-in file tool of Claude Code; a permission rule written for it applies to all built-in tools that edit files.",
    remember:
      "A path rule other than * for Write or NotebookEdit is accepted but never matched: use Edit(docs/**) in place of Write(docs/**).",
    example: "Edit(//tmp/scratch.txt) matches edits to the absolute path /tmp/scratch.txt.",
    source: PERMISSIONS,
  },
  {
    id: "gl-d2-015",
    domain: "D2",
    taskId: "2.5",
    term: "Write",
    definition:
      "Built-in tool that creates a file or overwrites an existing one, unlike Edit, which replaces a string in an existing file.",
    remember:
      "Hooks always get its file_path as an absolute path: Claude Code expands ~ and relative paths first, so a path check can't be bypassed that way.",
    example:
      'A PostToolUse hook with the matcher "Write" and "async": true runs a test script after every call while Claude keeps working.',
    source: HOOKS,
  },

  // 2.1
  {
    id: "gl-d2-016",
    domain: "D2",
    taskId: "2.1",
    term: "tool namespacing",
    definition:
      "Prefixing each tool name with its service when your tools span multiple services or resources.",
    remember:
      "It keeps tool selection unambiguous as your library grows, and matters most when you use tool search.",
    example: "github_list_prs and slack_send_message, each name starting with its service.",
    source: DEFINE_TOOLS,
  },
  {
    id: "gl-d2-017",
    domain: "D2",
    taskId: "2.1",
    term: "input_schema",
    definition:
      "Part of a user-defined tool definition: a JSON Schema object that defines the parameters the tool expects.",
    remember:
      "Name mandatory parameters in its required array; a property not listed there is optional.",
    example:
      'get_weather with "required": ["location"] needs a location string, while unit is optional and limited by an enum to celsius or fahrenheit.',
    source: DEFINE_TOOLS,
  },

  // 2.2
  {
    id: "gl-d2-018",
    domain: "D2",
    taskId: "2.2",
    term: "Tool Execution Errors",
    definition:
      "MCP error kind whose result carries actionable feedback that the model can use to self-correct and retry with adjusted parameters, unlike problems with the request structure itself.",
    remember:
      "An unknown tool is a protocol error, but a call with an expired or unknown state handle should return this kind of error, so the model can create a new handle.",
    example:
      'The tool answers "Invalid departure date: must be in the future.", so the model can call it again with a later date.',
    source: MCP_TOOLS_SPEC,
  },

  // 2.3
  {
    id: "gl-d2-019",
    domain: "D2",
    taskId: "2.3",
    term: "tools (subagent frontmatter)",
    definition:
      "Field of a subagent file's frontmatter that lists the tools the subagent can use, as a comma-separated string such as Read, Grep, Bash or as a YAML list.",
    remember:
      "With disallowedTools also set, that deny list is applied first and this list is resolved against the rest, so a tool listed in both is removed.",
    example: "tools: Read, Grep, Glob, Bash still lets the subagent change files through Bash.",
    source: SUBAGENTS,
  },

  // 2.4
  {
    id: "gl-d2-020",
    domain: "D2",
    taskId: "2.4",
    term: "local scope",
    definition:
      "Default MCP installation scope: the server loads only in the project where you added it and stays private to you.",
    remember:
      "The name differs from general local settings: such a server is not stored in the project's .claude/settings.local.json.",
    example:
      "claude mcp add --transport http stripe https://mcp.stripe.com, with no --scope flag, adds the server at this scope.",
    source: MCP,
  },

  // D3 Claude Code Configuration & Workflows
  {
    id: "gl-d3-001",
    domain: "D3",
    taskId: "3.1",
    term: "CLAUDE.md",
    definition:
      "Markdown file of persistent instructions. Copies in the working directory and every directory above it load at launch and are concatenated.",
    remember:
      "Files add up rather than override; files in subdirectories load only when Claude works there.",
    example:
      "Keep each file under 200 lines and move instructions for one area into path-scoped rules.",
    source: MEMORY,
  },
  {
    id: "gl-d3-002",
    domain: "D3",
    taskId: "3.1",
    term: "CLAUDE.local.md",
    definition:
      "Private per-project instruction file at the project root that loads alongside the shared team file and belongs in .gitignore.",
    remember:
      "Personal preferences such as your sandbox URLs go here, not into the committed project file.",
    source: MEMORY,
  },
  {
    id: "gl-d3-003",
    domain: "D3",
    taskId: "3.1",
    term: "@path/to/import",
    definition:
      "Syntax in a memory file that expands another file into context at launch; relative paths resolve from the file that contains it.",
    remember: "Imports nest at most four hops deep, and a path inside backticks stays literal.",
    source: MEMORY,
  },
  {
    id: "gl-d3-004",
    domain: "D3",
    taskId: "3.3",
    term: ".claude/rules/",
    definition:
      "Project directory of topic-specific Markdown instruction files, discovered recursively, for splitting up large instruction sets.",
    remember:
      "A rule without paths frontmatter loads at launch with the same priority as .claude/CLAUDE.md.",
    source: MEMORY,
  },
  {
    id: "gl-d3-005",
    domain: "D3",
    taskId: "3.3",
    term: "paths",
    definition:
      "Frontmatter field of glob patterns that scopes a rule, so it loads only when Claude reads, writes or edits a matching file.",
    remember:
      "It is the only frontmatter field Claude Code reads from a rule; any other field is ignored.",
    example: 'A rule with "src/api/**/*.ts" in this field loads only for those API files.',
    source: MEMORY,
  },
  {
    id: "gl-d3-006",
    domain: "D3",
    taskId: "3.2",
    term: "SKILL.md",
    definition:
      "File that defines a skill: YAML frontmatter that says when to use it, then the Markdown instructions Claude follows when it runs.",
    remember:
      "By default only the description sits in context; the full body loads when the skill is invoked.",
    example:
      "~/.claude/skills/summarize-changes/ with this file inside gives the /summarize-changes command.",
    source: SKILLS,
  },
  {
    id: "gl-d3-007",
    domain: "D3",
    taskId: "3.2",
    term: "disable-model-invocation",
    definition:
      "Skill frontmatter setting that stops Claude from loading the skill on its own, so it runs only when you type /name.",
    remember:
      "user-invocable: false is the reverse: only Claude invokes the skill and the / menu hides it.",
    source: SKILLS,
  },
  {
    id: "gl-d3-008",
    domain: "D3",
    taskId: "3.2",
    term: "context: fork",
    definition:
      "Skill frontmatter setting that runs the skill in a forked subagent context instead of the main conversation.",
    remember:
      "The agent field picks the subagent type; the subagent returns a summary to the main conversation.",
    source: SKILLS,
  },
  {
    id: "gl-d3-009",
    domain: "D3",
    taskId: "3.4",
    term: "plan mode",
    definition: "Mode in which Claude reads files and proposes a plan before starting the work.",
    remember: "Use it for changes you want to review first.",
    example: "Start with claude --permission-mode plan; the status bar then shows plan mode on.",
    source: COMMON_WORKFLOWS,
  },
  {
    id: "gl-d3-010",
    domain: "D3",
    taskId: "3.5",
    term: "checkpoint",
    definition:
      "Saved state of the files Claude edited with its own file tools in your main conversation; /rewind rolls the code, the conversation or both back to an earlier prompt.",
    remember:
      "A file that only a Bash command touched isn't restored, and checkpoints work alongside git rather than replacing it.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d3-011",
    domain: "D3",
    taskId: "3.6",
    term: "claude -p",
    definition:
      "Command form (long flag --print) that runs Claude Code non-interactively, for scripts and CI.",
    remember:
      "Add --bare in CI to skip auto-discovery of hooks, skills, MCP servers and CLAUDE.md.",
    example:
      'Pass the prompt "Find and fix the bug in auth.py" with --allowedTools "Read,Edit,Bash".',
    source: HEADLESS,
  },
  {
    id: "gl-d3-012",
    domain: "D3",
    taskId: "3.6",
    term: "Automation mode",
    definition:
      "How the Claude Code GitHub Action runs when the workflow provides a prompt input: it starts without waiting for a mention and reports in the run log.",
    remember:
      "Without a prompt input the action uses interactive mode and waits for @claude in a comment.",
    source: GITHUB_ACTIONS,
  },

  // 3.4 Plan mode vs direct execution
  {
    id: "gl-d3-013",
    domain: "D3",
    taskId: "3.4",
    term: "acceptEdits",
    definition:
      "Permission mode in which, on your computer, Claude creates and edits files in your working directory without prompting and also auto-approves common filesystem commands such as mkdir, mv, cp and rm.",
    remember:
      "Auto-approval covers only the working directory and additionalDirectories; paths outside, protected paths, critical-path rm removals and other non-read-only Bash commands still prompt.",
    example:
      "Start with claude --permission-mode acceptEdits, then review the changes in git diff afterwards instead of approving each edit.",
    source: PERMISSION_MODES,
  },
  {
    id: "gl-d3-014",
    domain: "D3",
    taskId: "3.4",
    term: "Shift+Tab",
    definition:
      "Key that cycles permission modes during a CLI session: default, then acceptEdits, then plan where available; bypassPermissions and then auto join the end of the cycle only when enabled.",
    remember:
      "At the plan approval prompt it approves the plan, so press Esc first; dontAsk never appears in the cycle.",
    example: "In a session that started in auto mode, the first press switches to default.",
    source: PERMISSION_MODES,
  },
  {
    id: "gl-d3-015",
    domain: "D3",
    taskId: "3.4",
    term: "auto mode",
    definition:
      "Permission mode in which a classifier model reviews actions before they run and blocks the ones it judges risky, instead of routine permission prompts.",
    remember:
      "It reduces prompts but doesn't guarantee safety; if it isn't available to the session, a session set to it starts in Manual instead.",
    example:
      "With Claude Code v2.1.283 or later it is the built-in starting mode for interactive terminal and VS Code sessions.",
    source: PERMISSION_MODES,
  },
  // 3.5 Iterative refinement techniques
  {
    id: "gl-d3-016",
    domain: "D3",
    taskId: "3.5",
    term: "interview pattern",
    definition:
      "Asking Claude to question you when you don't know exactly what you want yet: it asks multiple-choice questions about the parts you haven't pinned down until the answers add up to a spec.",
    remember:
      "Once the spec file exists, build from it in a fresh session, so the build starts with a clean context and a written definition of done.",
    example: '"Interview me until you could write the spec, then write it to SPEC.md."',
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d3-017",
    domain: "D3",
    taskId: "3.5",
    term: "check to run",
    definition:
      "Something Claude can run that comes back pass or fail, such as a test file, a build's exit code, a linter or a script that diffs output against a fixture, so it can fix and re-run until it passes.",
    remember:
      'Without one, "looks done" is all Claude has to go on, and you become the test suite.',
    example:
      "If the repo already has one, the most useful line in CLAUDE.md is the command that runs it.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d3-018",
    domain: "D3",
    taskId: "3.5",
    term: "/goal",
    definition:
      "Command that sets a condition which a separate model checks against the conversation after every turn; Claude keeps going until it is met.",
    remember:
      "You rarely need it in a session you watch; it matters for long background runs, where Claude may end a turn with a progress summary while items are still open.",
    example: "/goal all tests in tests/auth pass and lint is clean",
    source: BEST_PRACTICES,
  },
  // 3.3 Path-specific rules
  {
    id: "gl-d3-019",
    domain: "D3",
    taskId: "3.3",
    term: "user-level rules",
    definition:
      "Personal rule files in ~/.claude/rules/ that apply to every project on your machine, for preferences you want everywhere.",
    remember:
      "They load before project rules, but neither set overrides the other: on a conflict Claude may follow either, so keep them consistent.",
    example: "With CLAUDE_CONFIG_DIR set, keep them in $CLAUDE_CONFIG_DIR/rules/ instead.",
    source: MEMORY,
  },
  {
    id: "gl-d3-020",
    domain: "D3",
    taskId: "3.3",
    term: "InstructionsLoaded",
    definition:
      "Hook event that fires when a CLAUDE.md or .claude/rules/*.md file is loaded into context: at session start and again when files load lazily, such as a rule whose paths match.",
    remember:
      "It has no decision control and can't block or change loading; use it to log which files loaded and why.",
    example:
      'The matcher runs against load_reason, so "path_glob_match|nested_traversal" fires only for lazy loads.',
    source: HOOKS,
  },
  // 3.6 Claude Code in CI/CD
  {
    id: "gl-d3-021",
    domain: "D3",
    taskId: "3.6",
    term: "--json-schema",
    definition:
      "Flag that, together with --output-format json, makes a claude -p run return output conforming to a schema you pass, in the structured_output field, next to metadata such as session ID and usage.",
    remember:
      "An invalid schema makes claude exit with an error; the format keyword is accepted but treated as an annotation, not enforced.",
    example:
      'claude -p "Extract the main function names from auth.py" --output-format json with a schema that requires a functions array.',
    source: HEADLESS,
  },
  {
    id: "gl-d3-022",
    domain: "D3",
    taskId: "3.6",
    term: "claude_args",
    definition:
      "Input of the Claude Code GitHub Action that passes command-line flags, such as --max-turns, --model or --allowedTools, through to the run.",
    remember:
      "When upgrading from @beta to @v1, options such as max_turns and model move into this one input.",
    example:
      'claude_args: "--max-turns 5 --model claude-sonnet-5 --mcp-config /path/to/config.json"',
    source: GITHUB_ACTIONS,
  },
  // 3.1 CLAUDE.md hierarchy
  {
    id: "gl-d3-023",
    domain: "D3",
    taskId: "3.1",
    term: "claudeMdExcludes",
    definition:
      "Setting that skips specific CLAUDE.md or rules files by path or glob pattern, matched against absolute file paths, for example other teams' files in a large monorepo.",
    remember: "It can't exclude a managed CLAUDE.md, and its arrays merge across settings layers.",
    example:
      'Put "**/monorepo/CLAUDE.md" in it in .claude/settings.local.json, so the exclusion stays local to your machine.',
    source: MEMORY,
  },
  // 3.2 Custom slash commands and skills
  {
    id: "gl-d3-024",
    domain: "D3",
    taskId: "3.2",
    term: "allowed-tools",
    definition:
      "Skill frontmatter field that lets Claude use the listed tools without asking for approval once the skill is invoked.",
    remember:
      "Not the SDK option allowedTools: this grant is temporary (in the main conversation it clears with your next message after the invoking turn), and unlisted tools still follow your permission settings.",
    example:
      "A commit skill with Bash(git add *) Bash(git commit *) Bash(git status *) in this field.",
    source: SKILLS,
  },

  // D4 Prompt Engineering & Structured Output
  {
    id: "gl-d4-001",
    domain: "D4",
    taskId: "4.1",
    term: "key test",
    definition:
      "Clarity test for a prompt: show it to a colleague with minimal context and ask them to follow it. If they would be confused, Claude will be too.",
    remember:
      "Also give the reason behind an instruction; Claude generalizes from the explanation.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-002",
    domain: "D4",
    taskId: "4.1",
    term: "XML tags",
    definition:
      "Markup such as <instructions>, <context> and <input> that wraps each kind of content, so a complex prompt is parsed unambiguously.",
    remember: "Use consistent, descriptive names and nest them when the content has a hierarchy.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-003",
    domain: "D4",
    taskId: "4.1",
    term: "long context prompting",
    definition:
      "Structuring a prompt with large inputs (20k+ tokens): long documents go near the top, above the query, instructions and examples.",
    remember: "Put the query at the end: in tests this improved quality by up to 30 percent.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-004",
    domain: "D4",
    taskId: "4.2",
    term: "few-shot prompting",
    definition:
      "Steering output format, tone and structure by including a few well-crafted examples in the prompt.",
    remember:
      "Make 3 to 5 examples relevant and diverse, and wrap them in <example> tags apart from instructions.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-005",
    domain: "D4",
    taskId: "4.3",
    term: "prefill",
    definition:
      "Partial assistant message for Claude to continue from, formerly used to force formats such as JSON or to skip preambles.",
    remember:
      "From Claude 4.6 models it returns a 400 error on the last assistant turn; use structured outputs.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-006",
    domain: "D4",
    taskId: "4.3",
    term: "strict tool use",
    definition:
      "Setting strict: true on a tool definition, so grammar-constrained sampling guarantees that the tool inputs match its JSON Schema.",
    remember: 'Without it Claude may send "2" instead of 2 or omit required fields.',
    example: 'A booking tool then always gets passengers: 2, never "two" or "2".',
    source: STRICT_TOOLS,
  },
  {
    id: "gl-d4-007",
    domain: "D4",
    taskId: "4.3",
    term: "outputFormat",
    definition:
      "Agent SDK query() option (output_format in Python) that takes a JSON Schema; the result message then carries the validated data in structured_output.",
    remember:
      "The agent can still use any tools; the SDK validates the final output and re-prompts on a mismatch.",
    source: SDK_STRUCTURED,
  },
  {
    id: "gl-d4-008",
    domain: "D4",
    taskId: "4.4",
    term: "error_max_structured_output_retries",
    definition:
      "Result subtype when no valid output remained after multiple attempts: validation failures, or a model-fallback retraction with no successful retry.",
    remember:
      "A success result without a structured_output value must be treated as a failure too.",
    source: SDK_STRUCTURED,
  },
  {
    id: "gl-d4-009",
    domain: "D4",
    taskId: "4.4",
    term: "self-correction",
    definition:
      "Chaining pattern: Claude writes a draft, reviews it against criteria, then refines it based on the review, each step a separate API call.",
    remember: "Separate calls let you log, evaluate or branch at any step.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-010",
    domain: "D4",
    taskId: "4.6",
    term: "review against your spec",
    definition:
      "Check before calling work done: a subagent reviews the diff in a fresh context against your spec and reports gaps.",
    remember:
      "The reviewer has not seen your conversation; ask it to report gaps that affect correctness and skip style.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d4-011",
    domain: "D4",
    taskId: "4.5",
    term: "Message Batches API",
    definition:
      "API that processes large volumes of Messages requests asynchronously, charged at 50% of standard API prices.",
    remember:
      "Most batches finish within an hour, but they can take up to 24 hours: only for work that can wait.",
    source: BATCH,
  },
  {
    id: "gl-d4-012",
    domain: "D4",
    taskId: "4.5",
    term: "custom_id",
    definition:
      "Unique label of 1 to 64 letters, digits, hyphens or underscores that identifies each request inside a batch.",
    remember: "Results can come back in any order, so match them by this label, never by position.",
    source: BATCH,
  },

  // 4.2 (had 1 term)
  {
    id: "gl-d4-013",
    domain: "D4",
    taskId: "4.2",
    term: "example tags",
    definition:
      "Markup that wraps each example in a prompt, with a plural wrapper around a set of them, so Claude can tell the examples apart from the instructions.",
    remember:
      "One tag per example, all inside one outer wrapper; it is the structure rule for examples, next to relevant and diverse.",
    example:
      "<examples><example>first case</example><example>second case</example></examples>, kept apart from <instructions>.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-014",
    domain: "D4",
    taskId: "4.2",
    term: "diverse examples",
    definition:
      "Examples in a prompt that cover edge cases and vary enough that Claude doesn't pick up unintended patterns.",
    remember:
      "Vary the examples on purpose: a trait they all share by accident can become a pattern Claude copies.",
    example:
      "For a ticket classifier, show a short ticket, a long one and an edge case, not three tickets of the same kind.",
    source: PROMPTING,
  },
  {
    id: "gl-d4-015",
    domain: "D4",
    taskId: "4.2",
    term: "relevant examples",
    definition: "Examples in a prompt that mirror your actual use case closely.",
    remember:
      "Take them from the real task, not from a generic one: they should look like the inputs Claude will really get.",
    example:
      "A prompt that summarizes support tickets shows real-looking support tickets, not news articles.",
    source: PROMPTING,
  },

  // 4.6 (had 1 term)
  {
    id: "gl-d4-016",
    domain: "D4",
    taskId: "4.6",
    term: "read-only reviewer",
    definition:
      "Custom subagent in .claude/agents/ that gets only the tools Read, Grep and Glob, so it can review changes but can't edit anything.",
    remember:
      "The limit is enforced by Claude Code through the tools field, not requested in a prompt.",
    example:
      ".claude/agents/reviewer.md with tools: Read, Grep, Glob, used after implementing a feature, before opening the PR.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d4-017",
    domain: "D4",
    taskId: "4.6",
    term: "second-session review",
    definition:
      "Check of new code by a separate Claude Code instance that never watched it being written; you paste its findings back into the one that wrote it.",
    remember: "Same idea as /code-review, except that you carry the messages between the sessions.",
    example: "One session writes the rate limiter, another reviews @src/middleware/rateLimiter.ts.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d4-018",
    domain: "D4",
    taskId: "4.6",
    term: "--comment",
    definition:
      "Argument of the code-review plugin's skill in a Claude Code GitHub Actions review workflow that makes Claude post its review on the pull request: inline on each issue, or as one summary when it finds none.",
    remember:
      "Without it Claude posts nothing and the findings are only in the workflow run log; keep the claude_args line that allows the inline-comment tool too.",
    example:
      'prompt: "/code-review:code-review --comment ${{ github.repository }}/pull/${{ github.event.pull_request.number }}"',
    source: GITHUB_ACTIONS,
  },

  // 4.4
  {
    id: "gl-d4-019",
    domain: "D4",
    taskId: "4.4",
    term: "self-check",
    definition:
      "Instruction appended to a prompt that asks Claude to verify its answer against test criteria before it finishes; it catches errors reliably, especially for coding and math.",
    remember:
      "Claude Opus 5 is the exception: it verifies its own work well without being asked, so remove such instructions there to avoid over-verification.",
    example: 'Append "Before you finish, verify your answer against [test criteria]."',
    source: PROMPTING,
  },
  {
    id: "gl-d4-020",
    domain: "D4",
    taskId: "4.4",
    term: "optional fields",
    definition:
      "Properties of an Agent SDK structured output schema that are not listed in required, so the agent fills in what it can find and omits the rest.",
    remember:
      "If the task might not have all the information your schema requires, make those fields optional.",
    example:
      "A TODO schema requires text, file and line but leaves author and date out, since git blame may not be available for every file.",
    source: SDK_STRUCTURED,
  },

  // 4.5
  {
    id: "gl-d4-021",
    domain: "D4",
    taskId: "4.5",
    term: "processing_status",
    definition:
      "Field of a Message Batch that shows its stage: it starts as in_progress and changes to ended once all requests have finished processing and results are ready.",
    remember:
      "Right after a cancel it reads canceling; a canceled batch still ends as ended and might contain partial results.",
    example: "Poll the retrieval endpoint with the batch id until the field reads ended.",
    source: BATCH,
  },
  {
    id: "gl-d4-022",
    domain: "D4",
    taskId: "4.5",
    term: "results_url",
    definition:
      "Property of a Message Batch where its results can be downloaded, as a .jsonl file with one JSON object per request result on each line.",
    remember:
      "Results stay available for 29 days after the batch was created (created_at, not ended_at); after that you can still view the batch but not download its results.",
    example:
      "Because results can be large, stream them back and handle each line by its custom_id and result type.",
    source: BATCH,
  },

  // 4.1
  {
    id: "gl-d4-023",
    domain: "D4",
    taskId: "4.1",
    term: "role prompting",
    definition:
      "Giving Claude a persona in the system prompt, such as a specialist, to focus its behavior and tone for your use case.",
    remember: "Even a single sentence makes a difference.",
    example: 'system: "You are a helpful coding assistant specializing in Python."',
    source: PROMPTING,
  },

  // 4.3
  {
    id: "gl-d4-024",
    domain: "D4",
    taskId: "4.3",
    term: "StructuredOutput",
    definition:
      "Tool that Claude Code adds to an Agent SDK session when you set outputFormat (output_format in Python); the agent calls it to return its answer, and the system init message lists it in tools.",
    remember:
      "Read the validated data from structured_output on the result message, not from this tool's tool_use block.",
    example:
      "When your app logs tool calls, skip calls with this name and match their tool_result blocks by tool_use_id.",
    source: SDK_STRUCTURED,
  },

  // D5 Context Management & Reliability
  {
    id: "gl-d5-001",
    domain: "D5",
    taskId: "5.1",
    term: "context window",
    definition:
      "All the text a model can reference when generating a response, including the response itself: its working memory.",
    remember: "It is not the training data, and more of it isn't automatically better.",
    source: CONTEXT,
  },
  {
    id: "gl-d5-002",
    domain: "D5",
    taskId: "5.1",
    term: "context rot",
    definition: "Decline in accuracy and recall as the number of tokens in context grows.",
    remember:
      "A bigger window doesn't solve it: curating what goes in matters as much as the space.",
    source: CONTEXT,
  },
  {
    id: "gl-d5-003",
    domain: "D5",
    taskId: "5.1",
    term: "compaction",
    definition:
      "Automatic summary of older history when the context window nears its limit, keeping recent exchanges and key decisions.",
    remember:
      "Tell the compactor what to preserve in a CLAUDE.md section; it reads CLAUDE.md like any context.",
    example:
      "Send /compact as a prompt to run it on demand; a PreCompact hook can archive the transcript first.",
    source: AGENT_LOOP,
  },
  {
    id: "gl-d5-004",
    domain: "D5",
    taskId: "5.1",
    term: "/clear",
    definition:
      "Command that resets the context window entirely, meant for use between unrelated tasks.",
    remember:
      "After two failed corrections, reset and start over with a better prompt instead of correcting again.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d5-005",
    domain: "D5",
    taskId: "5.1",
    term: "prompt caching",
    definition:
      "Reusing a cached, stable prompt prefix, such as tool definitions, across requests to cut what you pay for those tokens.",
    remember:
      "Cached tokens still count in context: it changes the price, not the number of tokens.",
    source: TOOL_CONTEXT,
  },
  {
    id: "gl-d5-006",
    domain: "D5",
    taskId: "5.4",
    term: "context editing",
    definition:
      "Removing old tool_result blocks from the conversation history once they've served their purpose, without restarting the conversation.",
    remember: "Unlike prompt caching, it really takes tokens out of context.",
    source: TOOL_CONTEXT,
  },
  {
    id: "gl-d5-007",
    domain: "D5",
    taskId: "5.4",
    term: "Explore",
    definition:
      "Built-in fast subagent for searching and analyzing codebases that keeps exploration results out of the main conversation.",
    remember:
      "Edit, Write and NotebookEdit are excluded, and it starts without your CLAUDE.md files.",
    example: "Claude gives it a thoroughness level: quick, medium or very thorough.",
    source: SUBAGENTS,
  },
  {
    id: "gl-d5-008",
    domain: "D5",
    taskId: "5.4",
    term: "MAX_MCP_OUTPUT_TOKENS",
    definition:
      "Environment variable that sets the maximum MCP tool output in tokens in Claude Code; the default is 25,000.",
    remember:
      "A warning shows above 10,000 tokens; a result over the limit is saved to a file Claude reads when needed.",
    source: MCP,
  },
  {
    id: "gl-d5-009",
    domain: "D5",
    taskId: "5.2",
    term: "AskUserQuestion",
    definition: "Built-in tool Claude uses to ask the user clarifying questions.",
    remember:
      "An allow rule doesn't approve it: it falls through to the canUseTool callback, and in dontAsk mode it is denied instead.",
    source: SDK_PERMISSIONS,
  },
  {
    id: "gl-d5-010",
    domain: "D5",
    taskId: "5.3",
    term: "API errors in subagents",
    definition:
      "Failures such as a usage limit or repeated server error that end a helper agent's run and are reported back to Claude, with any partial text output.",
    remember:
      "A background one is marked failed, but its last output comes with the error, so partial work isn't lost.",
    source: SUBAGENTS,
  },
  {
    id: "gl-d5-011",
    domain: "D5",
    taskId: "5.5",
    term: "canUseTool",
    definition:
      "Agent SDK callback that decides at runtime on tool calls the permission rules and mode leave open, for example by asking a person.",
    remember:
      "An ask rule always reaches it, even in bypassPermissions; in dontAsk mode it is skipped and the call denied.",
    source: SDK_PERMISSIONS,
  },
  {
    id: "gl-d5-012",
    domain: "D5",
    taskId: "5.6",
    term: "quote extraction",
    definition:
      "Asking Claude to quote the relevant parts of long documents first, before it carries out its task.",
    remember: "The quotes ground the answer and help Claude ignore the rest of the document.",
    source: PROMPTING,
  },
  // 5.2 Escalation and ambiguity resolution
  {
    id: "gl-d5-013",
    domain: "D5",
    taskId: "5.2",
    term: "MCP elicitation",
    definition:
      "Way for an MCP server to request structured input from you mid-task: Claude Code shows an interactive dialog in the terminal and passes your response back to the server.",
    remember:
      "Besides form fields there is URL mode, where Claude Code asks whether to open a link in your browser; on older protocol revisions some connections, such as claude.ai connectors, allow form mode only.",
    example: "A server asks for a project name and a due date; you fill in the fields and submit.",
    source: MCP,
  },
  {
    id: "gl-d5-014",
    domain: "D5",
    taskId: "5.2",
    term: "requiresUserInteraction",
    definition:
      "Key _meta[\"anthropic/requiresUserInteraction\"] that an MCP server sets to true in a tool's tools/list entry, so Claude Code shows that tool's permission prompt on every call, even in acceptEdits, auto and bypassPermissions modes.",
    remember:
      'Only the JSON Boolean true counts, any other value is ignored, and the prompt offers no "don\'t ask again" option.',
    example:
      "A grant_access tool for a consent step, where auto-approval would mean no human ever agreed.",
    source: MCP,
  },
  {
    id: "gl-d5-015",
    domain: "D5",
    taskId: "5.2",
    term: "do_not_act_before_instructions",
    definition:
      "Sample system-prompt block that makes Claude more hesitant: no implementation or file changes unless clearly instructed, and information, research and recommendations when intent is ambiguous.",
    remember:
      "Its counterpart default_to_action makes Claude implement changes rather than only suggest them.",
    example:
      'Phrasing matters too: "Can you suggest some changes to improve this function?" sometimes gets only suggestions, "Change this function to improve its performance." gets the edits.',
    source: PROMPTING,
  },

  // 5.3 Error propagation in multi-agent systems
  {
    id: "gl-d5-016",
    domain: "D5",
    taskId: "5.3",
    term: "invalid tool call",
    definition:
      "Tool use Claude attempted incorrectly, for example with a required parameter missing; it usually means Claude lacked the information to use the tool correctly.",
    remember:
      "During development, the best approach is to try again with more detailed description values in your tool definitions.",
    example:
      "Reply with a tool_result \"Error: Missing required 'location' parameter\" and is_error: true; Claude can then call again with the value filled in.",
    source: HANDLE_CALLS,
  },
  {
    id: "gl-d5-017",
    domain: "D5",
    taskId: "5.3",
    term: "error_during_execution",
    definition:
      "Result subtype of an Agent SDK loop that an error interrupted, for example a cancelled request; the result field with the final text is missing.",
    remember:
      "It still carries session_id and the cost fields, but after a session crash the cost fields may be zeroed, stop_reason is null and the process exits.",
    example:
      "Check the subtype before reading result, then use the session_id to resume after the error.",
    source: AGENT_LOOP,
  },
  {
    id: "gl-d5-018",
    domain: "D5",
    taskId: "5.3",
    term: "fallback model chain",
    definition:
      "Configured list of models: when a subagent hits a failure it covers, such as its model being unavailable, Claude Code switches the subagent to the first model that accepts the request.",
    remember:
      "The subagent keeps working instead of ending on the error; a report that opens with the line below shows it finished on a fallback model.",
    example: "⚠ This agent switched to <model> because its earlier model could not be used.",
    source: SUBAGENTS,
  },

  // 5.5 Human review workflows, confidence calibration
  {
    id: "gl-d5-019",
    domain: "D5",
    taskId: "5.5",
    term: "always_ask",
    definition:
      "Value of a custom tool's permission_policy that stops allowedTools from approving the tool's calls, so they can reach your canUseTool callback even though the tool is listed.",
    remember:
      "TypeScript-only (Agent SDK v0.3.301 or later); in auto or plan mode also set destructiveHint: true, or the classifier can approve some calls.",
    example:
      'tools: [{ name: "get_temperature", permission_policy: "always_ask" }] on the config object createSdkMcpServer() returns.',
    source: SDK_CUSTOM_TOOLS,
  },
  {
    id: "gl-d5-020",
    domain: "D5",
    taskId: "5.5",
    term: "PermissionRequest",
    definition:
      "Hook event that runs only when Claude Code is about to ask you for permission, or would otherwise auto-deny a call that can't prompt; it can allow or deny on your behalf.",
    remember:
      "PreToolUse runs before every tool call; this event decides through a decision object and doesn't read exit code 2 as a decision.",
    example:
      "In a -p run outside dontAsk mode with no canUseTool callback or --permission-prompt-tool, a call that would prompt is denied unless such a hook approves it.",
    source: HOOKS,
  },
  {
    id: "gl-d5-021",
    domain: "D5",
    taskId: "5.5",
    term: "--permission-prompt-tool",
    definition:
      "CLI flag that names an MCP tool to answer approval requests in non-interactive mode, passed by its full name such as mcp__<server>__<tool>.",
    remember:
      "It can't approve an MCP tool marked as requiring user interaction: Claude Code turns an allow result for one into a deny (v2.1.199 or later).",
    example:
      'claude -p --mcp-config ./mcp.json --permission-prompt-tool mcp__permissions__approve "query"',
    source: CLI,
  },

  // 5.6 Information provenance and uncertainty
  {
    id: "gl-d5-022",
    domain: "D5",
    taskId: "5.6",
    term: "investigate_before_answering",
    definition:
      "Sample prompt block against hallucinations in agentic coding: Claude never speculates about code it hasn't opened and reads the relevant files first.",
    remember:
      "If the user names a specific file, Claude must read it first; claims without investigating only when certain of the answer.",
    source: PROMPTING,
  },
  {
    id: "gl-d5-023",
    domain: "D5",
    taskId: "5.6",
    term: "resource_link",
    definition:
      "Content type in an MCP tool result that returns the URI of a resource, which the client can subscribe to or fetch, instead of embedding the resource itself.",
    remember:
      "A resource linked this way isn't guaranteed to appear in the results of resources/list.",
    example: '{ "type": "resource_link", "uri": "file:///project/src/main.rs", "name": "main.rs" }',
    source: MCP_TOOLS_SPEC,
  },
  {
    id: "gl-d5-024",
    domain: "D5",
    taskId: "5.6",
    term: "resource annotations",
    definition:
      "Optional hints on MCP resources, resource templates and content blocks that tell clients how to use or display them: audience, priority and lastModified.",
    remember:
      'priority runs from 0 (entirely optional) to 1 (effectively required); audience takes "user", "assistant" or both.',
    example:
      "A client filters resources by audience and uses priority to choose which to include in context.",
    source: MCP_RESOURCES_SPEC,
  },

  // 5.4 Context in large codebase exploration
  {
    id: "gl-d5-025",
    domain: "D5",
    taskId: "5.4",
    term: "programmatic tool calling",
    definition:
      "Claude writes one code block that calls several tools, and Anthropic's code execution sandbox runs it, instead of one tool_use and tool_result roundtrip per call.",
    remember:
      "The intermediate results never enter the conversation history; consider it for repetitive chains of small tool calls.",
    example:
      "Rather than five roundtrips, Claude emits one script that calls all five functions in the sandbox.",
    source: TOOL_CONTEXT,
  },
];
