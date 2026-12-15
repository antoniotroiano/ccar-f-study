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
const GITHUB_ACTIONS = "code.claude.com_github-actions.md";
const HEADLESS = "code.claude.com_headless.md";
const MCP = "code.claude.com_mcp.md";
const MEMORY = "code.claude.com_memory.md";
const SKILLS = "code.claude.com_skills.md";
const SUBAGENTS = "code.claude.com_sub-agents.md";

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
      "Hook that runs your check as a script when the turn would end and blocks it from ending until the check passes.",
    remember:
      "Hooks are deterministic and guarantee the action; CLAUDE.md instructions are only advisory.",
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
      "With any or tool the API prefills the reply, so Claude writes no text before the tool_use block.",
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
      "Local and user scope live in ~/.claude.json; Claude Code asks for approval before using these servers.",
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
    definition:
      "Mode in which Claude reads files and answers questions without making changes, separating exploration from execution.",
    remember:
      "Skip it when you could describe the diff in one sentence; use it for unclear or multi-file changes.",
    example:
      "Press Shift+Tab until the status bar shows it, or start with claude --permission-mode plan.",
    source: BEST_PRACTICES,
  },
  {
    id: "gl-d3-010",
    domain: "D3",
    taskId: "3.5",
    term: "checkpoint",
    definition:
      "Snapshot made by every prompt that starts a turn; /rewind restores the conversation, the code or both to it.",
    remember:
      "It tracks only edits made through Claude's file editing tools, not Bash, and doesn't replace git.",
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

  // D4 Prompt Engineering & Structured Output
  {
    id: "gl-d4-001",
    domain: "D4",
    taskId: "4.1",
    term: "golden rule",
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
      "Result subtype when no output matching the schema remained after the SDK's repeated attempts.",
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
    term: "adversarial review step",
    definition:
      "Check before calling work done: a subagent reviews the diff in a fresh context against the criteria you give it and reports gaps.",
    remember:
      "The reviewer sees the diff, not the reasoning behind it; ask it to flag only gaps that affect correctness.",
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
      "Built-in fast, read-only subagent for file discovery and code search that keeps exploration results out of the main conversation.",
    remember: "Write and Edit are denied, and it starts without your CLAUDE.md files.",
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
    definition:
      "Built-in tool Claude uses to ask the user clarifying questions, for example about requirements before it finalizes a plan.",
    remember:
      "An allow rule never auto-approves it: it always falls through to the canUseTool callback.",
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
];
