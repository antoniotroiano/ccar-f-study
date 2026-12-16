/* Domain 1 of the core catalog (see catalog.ts) */
import type { Question } from "../../types";
import { examGuideSource } from "./catalog";

export const D1_QUESTIONS: Question[] = [
  {
    id: "core-d1-001",
    domain: "D1",
    scenario: "s4",
    question:
      "Your codebase exploration agent sometimes writes summaries that mention files it never read. In the traces of these runs, the final API response contains a short text block such as \"Next I'll look at the config loader.\" followed by a Read tool_use block, and the loop returns that text to the engineer as the answer. Runs in which Claude's responses contain only tool_use blocks until the final summary work correctly. What change to the loop fixes this most reliably?",
    options: [
      'Return a response to the engineer once its text is longer than 200 characters or contains a heading such as "Summary", so progress notes are skipped.',
      "Base the decision on stop_reason: run the requested tools and send their results back while Claude asks for tool use, and finish only when Claude ends its turn.",
      "Add an instruction to the system prompt that Claude must never write text in the same response as a tool call, so that mixed responses no longer occur.",
      'Scan the text for phrases that announce further work, such as "next", "let me" or "I will", and continue the loop whenever one of them appears.',
    ],
    correct: [1],
    explanation:
      'The Messages API reports why each response ended. stop_reason "tool_use" means Claude is waiting for tool results, even when the response also contains text; "end_turn" means Claude has finished. Driving the loop by this field executes every requested Read before the summary is written, so the summary only refers to files that were actually read. Content-based checks such as text length or phrases only guess at completion and fail on mixed responses like the ones in the traces.',
    optionExplanations: [
      "This guesses completion from the content of the response: a long note next to a tool call would still end the loop, while the API states explicitly why the response ended.",
      'stop_reason is "tool_use" when Claude wants tools executed and "end_turn" when it is finished, so the loop continues and stops exactly when it should.',
      "Text next to a tool call is legitimate, and a prompt instruction is only followed probabilistically, so the loop would still stop early in some runs.",
      "Parsing natural-language signals to decide whether the loop ends is listed in the guide as an anti-pattern; phrasing varies and the check will miss cases.",
    ],
    source: examGuideSource(
      "1.1",
      'continues when stop_reason is "tool_use" and terminates when stop_reason is "end_turn"',
    ),
    docs: [
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote:
          'In practice this reads as: while stop_reason == "tool_use", run the tools and continue the conversation.',
      },
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote: "The response has a stop_reason of tool_use and one or more tool_use content blocks",
      },
    ],
  },
  {
    id: "core-d1-002",
    domain: "D1",
    objectives: ["O03"],
    scenario: "s3",
    question:
      'For the topic "remote work and productivity", the web search subagent returns 14 relevant sources and the document analysis subagent summarizes six studies correctly. The final report, however, cites none of these sources and relies on general statements. The coordinator\'s logs show that it invoked the synthesis subagent through the Task tool with the prompt "Synthesize the research findings collected so far into a cited summary." What is the most effective fix?',
    options: [
      "Pass only the list of source URLs to the synthesis subagent and give it a fetch tool, so that it can read and cite the sources itself.",
      "Update the synthesis subagent's AgentDefinition so that its system prompt tells it to always build on the findings gathered by the other subagents.",
      "Run the synthesis subagent on a model with a larger context window, so that it can keep all of the earlier findings available while writing.",
      "Pass the search results and document summaries, together with their source URLs, as part of the prompt the coordinator sends to the synthesis subagent.",
    ],
    correct: [3],
    explanation:
      "Subagents start with an isolated context: they do not see the coordinator's conversation or other subagents' results unless these are written into their prompt. The prompt \"Synthesize the findings collected so far\" refers to findings the synthesis subagent never received, so it falls back on general knowledge. Passing the search results and document summaries together with their source URLs gives it both the content and the metadata it needs for citations.",
    optionExplanations: [
      "The sources survive, but the analysed findings are lost, the documents are processed twice, and the synthesis agent gets a tool outside its role.",
      "A system prompt cannot give the subagent access to findings it never received; instructions do not replace explicit context.",
      "The findings never reach the subagent at all, so a larger context window has nothing more to hold.",
      "Subagents do not inherit the coordinator's conversation history, so the findings and their sources have to be handed over explicitly in the prompt.",
    ],
    source: examGuideSource(
      "1.3",
      "Including complete findings from prior agents directly in the subagent's prompt",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "The only content you pass from parent to subagent is the Agent tool's prompt string",
      },
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote: "Its own system prompt (AgentDefinition.prompt) and the Agent tool's prompt",
      },
    ],
  },
  {
    id: "core-d1-003",
    domain: "D1",
    objectives: ["O01"],
    scenario: "s3",
    question:
      "A research run on a broad topic takes more than six minutes. The coordinator splits the topic into four independent subtopics and delegates each one to a web search subagent through the Task tool; each subagent finishes in about 90 seconds. The trace shows that the four subagent executions start at 0:05, 1:40, 3:15 and 4:50, each one right after the previous one has returned. Which change reduces the end-to-end latency the most without reducing coverage?",
    options: [
      "Have the coordinator request all four subagent tasks within the same response, so that they run concurrently instead of one after another.",
      "Use fork_session to branch the coordinator into four sessions, one per subtopic, and merge the four resulting reports at the end of the run.",
      "Submit the four subagent requests through the Message Batches API, which processes them together and at half the cost of individual calls.",
      "Reduce each subagent's search depth, so that each of the four runs finishes in about 45 seconds instead of 90 seconds.",
    ],
    correct: [0],
    explanation:
      "The trace shows the four subagents running strictly one after another, although the subtopics are independent. A coordinator can spawn several subagents in parallel by emitting multiple Task tool calls in the same response. The run then takes roughly as long as the slowest subagent, about 90 seconds plus coordination, instead of more than six minutes, while every subtopic is still researched to the same depth. Note: in current Claude Code the Task tool is called Agent; Task still works as an alias.",
    optionExplanations: [
      "Several Task tool calls in one coordinator response spawn the subagents in parallel, so the run takes about as long as the slowest subagent.",
      "fork_session branches a session's history to explore an alternative approach; each fork carries the full coordinator context and needs a separate merge step, while several Task calls in one response give the coordinator parallel subagents directly.",
      "The batch API saves cost but gives no latency guarantee and does not support multi-turn tool calling within a request.",
      "Shallower searches cut coverage, which the requirement rules out, and the four runs would still happen one after another.",
    ],
    source: examGuideSource(
      "1.3",
      "emitting multiple Task tool calls in a single coordinator response rather than across separate turns",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "multiple subagents can run concurrently, so independent subtasks finish in the time of the slowest one rather than the sum of all of them.",
      },
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote: "By default, Claude may call multiple tools in a single response.",
      },
    ],
  },
  {
    id: "core-d1-004",
    domain: "D1",
    scenario: "s1",
    question:
      "Your support agent may issue refunds up to $500 on its own; anything above must be approved by a human. In production, about 1 in 200 refund conversations still ends with process_refund being executed for amounts between $520 and $900, usually after long, emotional exchanges. The agent's 80% first-contact resolution target must not suffer, and finance requires that no refund above $500 is ever executed without approval. What is the most appropriate change?",
    options: [
      "Detect amounts above $500 in the customer's messages and, in those turns, force a call to escalate_to_human through the tool_choice setting.",
      "Remove process_refund from the agent's tools and send every refund request to a human, so that no refund can ever be executed automatically.",
      "Intercept process_refund calls before they execute and, when the amount exceeds $500, block the call and route the case to escalate_to_human.",
      "Add a PostToolUse hook on process_refund that checks the refunded amount and alerts the finance team whenever it is above $500.",
    ],
    correct: [2],
    explanation:
      "Finance needs a guarantee, and prompt instructions or few-shot examples only lower the failure rate. A hook that intercepts process_refund before it executes can check the amount in code, block every call above $500 and hand the case to escalate_to_human. Refunds up to $500 still run automatically, so the first-contact resolution target is not affected. A PostToolUse hook would run too late, because the refund would already have been paid out.",
    optionExplanations: [
      "The amount the agent refunds is not always the amount the customer mentions, so keyword detection misses cases and also escalates refunds that would have been small.",
      "This guarantees compliance but sends every small refund to a human as well, which sacrifices the first-contact resolution target.",
      "A hook that intercepts the outgoing tool call enforces the limit deterministically and redirects only the policy-violating cases to a human.",
      "A PostToolUse hook runs after the refund has already been executed, so it can report the violation but not prevent it.",
    ],
    source: examGuideSource(
      "1.5",
      "Choosing hooks over prompt-based enforcement when business rules require guaranteed compliance",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote:
          "Block dangerous operations before they execute, like destructive shell commands or unauthorized file access",
      },
      {
        label: "Claude Code docs: Hooks guide",
        url: "https://code.claude.com/docs/en/hooks-guide.md",
        quote: "PostToolUse hooks can't undo actions since the tool has already executed.",
      },
    ],
  },
  {
    id: "core-d1-005",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s3",
    question:
      'A usage analysis of your research system shows that 60% of incoming queries are narrow factual questions, such as "When did the EU AI Act enter into force?". Every query still passes through all four subagents (search, document analysis, synthesis and report writing), which takes about four minutes and costs roughly $0.80 per query. Analysts complain about waiting for simple answers, while broad questions do benefit from the full pipeline. What is the most effective change?',
    options: [
      "Let the coordinator assess what each query requires and invoke only the subagents that this particular query actually needs.",
      "Keep the full pipeline, but run the document analysis and report-writing subagents on a smaller and cheaper model for every query.",
      "Run all four subagents in parallel for every query, so that the full pipeline finishes faster without changing which subagents are used.",
      "Cache the final reports of earlier queries and return a cached report whenever a new query is sufficiently similar to an earlier one.",
    ],
    correct: [0],
    explanation:
      "The coordinator is the component that understands the query, so it should decide which subagents a query actually needs instead of routing everything through the full pipeline. A narrow factual question can be answered with a search and a short synthesis, which cuts both waiting time and cost, while broad questions still get document analysis and a full report. This needs no extra infrastructure and keeps one system for both kinds of query.",
    optionExplanations: [
      "Dynamic selection matches the work to the query, so simple questions get fast, cheap answers and broad questions keep the full pipeline.",
      "A cheaper model lowers the cost per step, but every narrow question still runs through four stages it does not need, so the waiting time largely remains.",
      "The stages depend on each other (synthesis needs the search results), so they cannot simply run in parallel, and the cost stays the same.",
      "Caching only helps for repeated questions and risks outdated answers; new narrow questions would still run through the whole pipeline.",
    ],
    source: examGuideSource(
      "1.2",
      "dynamically select which subagents to invoke rather than always routing through the full pipeline",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Claude Opus 4.6 has a strong tendency to use subagents and might spawn them in situations where a simpler, direct approach would suffice.",
      },
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "Claude uses each subagent's description to decide when to delegate tasks.",
      },
    ],
  },
  {
    id: "core-d1-006",
    domain: "D1",
    objectives: ["O03"],
    scenario: "s1",
    question:
      'When your support agent escalates, it calls escalate_to_human with a short note such as "Customer needs help with a refund." Human agents work in a separate ticket tool, see only this note, and spend on average six minutes per case asking the customer again for their account, the order and what has already been tried. Conversations before escalation average 25 turns. How should the escalation be improved?',
    options: [
      "Have the agent write a free-text paragraph that summarizes the conversation in its own words, and attach it to the escalation.",
      "Let human agents look up the customer and the order themselves through an internal dashboard that calls get_customer and lookup_order.",
      "Have the agent pass a structured case record: who the customer is, what went wrong, what was already tried, and what it suggests next.",
      "Attach the full 25-turn conversation transcript to every escalation, so that the human agent can read everything the customer has said.",
    ],
    correct: [2],
    explanation:
      "Human agents do not see the conversation, so everything they need has to travel with the escalation. A structured handoff with fixed fields, such as the customer, the root cause found during the investigation, what was already tried and a recommended action, lets them continue where the agent stopped instead of starting over. Fixed fields make sure the key facts are always present and quick to find, which a free-text summary or a raw transcript does not guarantee.",
    optionExplanations: [
      "A free-text summary is better than the current note, but its content and length vary from case to case, and key facts such as the root cause may be missing.",
      "Account data alone does not tell the human what went wrong, what was already tried, or what the agent recommends.",
      "A structured record hands over the key facts and the agent's findings in a form the human can act on immediately.",
      "A 25-turn transcript takes time to read, and the key facts are scattered across it; a distilled, structured handoff is faster to act on.",
    ],
    source: examGuideSource(
      "1.4",
      "Compiling structured handoff summaries (customer ID, root cause, refund amount, recommended action)",
    ),
  },
  {
    id: "core-d1-007",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s4",
    question:
      "Engineers asked your agent to document the undocumented internal API of the logistics platform, about 220 endpoints. The agent runs a fixed pipeline that walks through the route files alphabetically and writes one page per endpoint. After a day, half of the pages describe deprecated or health-check endpoints, the core shipment endpoints are still missing, and many pages are wrong because a shared authentication middleware rewrites requests in a module the agent only reached at the end. How should the task be decomposed?",
    options: [
      "Keep the fixed pipeline but split the route files across parallel subagents, so that all 220 endpoints are documented much faster.",
      "Write one page per endpoint in separate passes, then run a final integration pass that checks the pages for consistency across endpoints.",
      'Skip all endpoints whose path contains "internal", "health" or "legacy", so that the effort goes into the endpoints that matter.',
      "Investigate first which endpoints matter and how requests flow through them, document in that order, and add subtasks as new findings appear.",
    ],
    correct: [3],
    explanation:
      "Documenting an unknown API is an open-ended task: which endpoints matter and which shared components shape their behavior only becomes clear while investigating. A fixed pipeline cannot react to that, which explains the wasted pages and the errors caused by the middleware discovered too late. An adaptive plan starts with an investigation, prioritizes the important endpoints, and generates new subtasks as discoveries are made, so the effort goes where it matters and findings feed back into the work.",
    optionExplanations: [
      "Parallel subagents make the same unprioritized pipeline faster but still document unimportant endpoints and discover the middleware too late.",
      "Separate passes plus an integration pass suit predictable multi-step work such as reviews; here the missing piece is prioritization and adaptation.",
      "A path-based heuristic guesses importance from names, misses important endpoints with other names, and does not solve the middleware problem.",
      "An adaptive investigation plan prioritizes by importance and turns discoveries, such as the shared middleware, into new subtasks.",
    ],
    source: examGuideSource(
      "1.6",
      "The value of adaptive investigation plans that generate subtasks based on what is discovered at each step",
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
    id: "core-d1-008",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s4",
    question:
      'Yesterday you analyzed the authentication module with Claude Code in a named session, "auth-investigation", reading 45 files and noting several suspected race conditions. Overnight, the team merged a large refactoring that changed 30 of those 45 files, including the ones with the suspected race conditions. Today you want to continue the investigation. What is the most reliable way to proceed?',
    options: [
      "Resume the session with --resume auth-investigation and tell Claude which files changed, so that it can re-analyze just those files.",
      "Start a new session and give it a structured summary of yesterday's findings, so that the current code is analyzed from a clean baseline.",
      "Resume the session with --resume auth-investigation and continue directly, since the earlier analysis still contains the relevant findings.",
      "Use fork_session on yesterday's session to create a branch, and compare the analysis in the branch with the original session.",
    ],
    correct: [1],
    explanation:
      "Resuming is worthwhile when most of the earlier context is still valid. Here two thirds of the analyzed files changed, including the suspicious ones, so most of yesterday's tool results are stale and would mislead the analysis. Starting fresh with a structured summary of the findings keeps the useful conclusions while Claude reads the current code. Resuming with a list of changed files is the right move when only a few files have changed.",
    optionExplanations: [
      "Informing a resumed session about specific changes works when few files changed; with 30 of 45 changed, most of the old context is stale.",
      "A fresh session with injected summaries avoids stale tool results while keeping yesterday's conclusions.",
      "Continuing without mentioning the changes lets Claude reason on file contents that no longer exist.",
      "fork_session is for exploring divergent approaches from a shared baseline; a fork would inherit the same stale results.",
    ],
    source: examGuideSource(
      "1.7",
      "starting fresh with injected summaries (when prior tool results are stale)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote:
          "Capture the results you need (analysis output, decisions, file diffs) as application state and pass them into a fresh session's prompt.",
      },
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote:
          "Resume a specific session by ID or name, or show an interactive picker to choose a session.",
      },
    ],
  },
  {
    id: "core-d1-009",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s3",
    question:
      'Reviewers rate 30% of your research reports as incomplete. In the trace for "economics of battery recycling", the search subagent returned 23 sources: 21 on collection costs and processing plants, one press release that mentions regulation in passing, and none on subsidies or tax incentives. The final report covers costs and plants in depth and gives regulatory incentives a single sentence. Synthesis is the last step before the report goes out. Which change would improve coverage the most?',
    options: [
      "Allow the synthesis subagent to request extra searches from the search subagent on its own whenever a section looks thin.",
      "Split each topic into more subtopics before searching, so that every subtopic gets its own search subagent from the very start.",
      "After synthesis, have the coordinator compare the draft with the research question, send new searches for weak sections, and redo the synthesis.",
      "Have the synthesis subagent mark thinly supported sections, and deliver the report to the user together with these markers.",
    ],
    correct: [2],
    explanation:
      "The trace shows that the first search simply did not find material on incentives, and nothing in the pipeline noticed. A coordinator that evaluates the synthesis against the research question can spot thin sections, send targeted searches for exactly those areas, and run the synthesis again until coverage is sufficient. A finer split upfront still runs only once and cannot react to what the first round missed, and markers only report the gap instead of closing it.",
    optionExplanations: [
      "This can close gaps, but it bypasses the coordinator, which then loses control over what is researched and cannot handle errors or routing consistently.",
      "Finer decomposition helps, but it is still a single pass; if a subtopic again returns little, nothing notices or follows up.",
      "An evaluation-and-refinement loop finds the thin areas after the fact and closes them with targeted research.",
      "Marking gaps is transparent, but it only reports a problem that a follow-up search could often solve.",
    ],
    source: examGuideSource(
      "1.2",
      "Implementing iterative refinement loops where the coordinator evaluates synthesis output for gaps",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "This structured approach helps Claude work through large corpora methodically and iteratively critique its findings.",
      },
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Provide clear success criteria: Define what constitutes a successful answer to your research question.",
      },
    ],
  },
  {
    id: "core-d1-010",
    domain: "D1",
    scenario: "s1",
    question:
      "In about 5% of refund conversations, your support agent quoted amounts a hundred times too high or told customers that a parcel arrived after the return cutoff when it had arrived before. The tool results in these traces show that the payments tool reports amounts as integer cents and the order tool as decimal euros, and that the shipping tool uses local time while the order tool uses UTC. The backend teams cannot change their APIs this quarter. What is the most reliable fix?",
    options: [
      "Convert amounts and times from all tools into one unit and one time zone in code after each tool call, before the results reach the agent.",
      "Describe the units and time zones of each tool in the system prompt, with examples, so that the agent can convert the values correctly itself.",
      "Give the agent a calculation tool that it can call whenever it needs to compare amounts or times that come from different backend tools.",
      "Have the agent restate every amount and date it relies on and ask the customer to confirm them before it takes any action.",
    ],
    correct: [0],
    explanation:
      "The agent has to reconcile cents with euros and local time with UTC on its own, and it gets this wrong in a noticeable share of cases. A hook that runs after each tool call can normalize these values in code before the model processes them, so the agent always sees one unit and one time zone. This is deterministic, needs no backend changes, and removes the source of the errors instead of asking the model to be more careful.",
    optionExplanations: [
      "Normalizing tool results in code before the model sees them removes the inconsistency independent of the model's behavior.",
      "Explaining the formats helps, but the model still has to convert them correctly every time, which is exactly where it fails.",
      "A calculation tool helps only when the agent recognizes that a conversion is needed and remembers to use it.",
      "Customers cannot verify internal timestamps or units reliably, and this adds friction without removing the cause of the errors.",
    ],
    source: examGuideSource(
      "1.5",
      "Implementing PostToolUse hooks to normalize heterogeneous data formats",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote:
          "To replace the tool's output before Claude sees it, set updatedToolOutput, which works for built-in and MCP tools in both SDKs.",
      },
      {
        label: "Claude Code docs: Hooks reference",
        url: "https://code.claude.com/docs/en/hooks.md",
        quote: "PostToolUse Runs immediately after a tool completes successfully.",
      },
    ],
  },
  {
    id: "core-d1-011",
    domain: "D1",
    objectives: ["O04"],
    scenario: "s3",
    question:
      "The coordinator's prompt for the search subagent prescribes twelve steps, starting with five queries built from fixed phrase patterns. Traces show that for niche topics, three of the five queries return nothing useful and the subagent delivers three sources. For broad topics, it returns after the fifth query, and reviewers list a dozen relevant sources it never found. What should change in the coordinator's instructions?",
    options: [
      "Keep the twelve steps, but allow the subagent to skip any step whose query returns nothing useful and continue with the next one.",
      "Remove the instructions and pass only the topic, so that the subagent decides everything about the search entirely on its own.",
      "Raise the fixed number of queries from five to fifteen, so that broad topics are covered and niche topics get more attempts.",
      "Tell the subagent what the report must answer and how to judge source quality and completeness, and leave the choice of queries to it.",
    ],
    correct: [3],
    explanation:
      "A fixed procedure cannot adapt to what the subagent finds: it wastes queries on niche topics and stops too early on broad ones. Stating what the research has to achieve and what counts as a good source and sufficient coverage gives the subagent room to choose and refine its own queries, while it still knows what a good result looks like. That combination makes the subagent adaptable without leaving it without direction.",
    optionExplanations: [
      "Skipping empty steps saves effort on niche topics, but broad topics still stop after the fixed queries.",
      "Passing only the topic gives flexibility but removes any shared standard for what good results look like.",
      "A larger fixed number wastes effort on niche topics and still caps broad topics at an arbitrary limit.",
      "A goal plus quality criteria lets the subagent adapt its search to each topic while aiming at the same standard.",
    ],
    source: examGuideSource(
      "1.3",
      "Designing coordinator prompts that specify research goals and quality criteria rather than step-by-step procedural instructions",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Provide clear success criteria: Define what constitutes a successful answer to your research question.",
      },
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          'Prefer general instructions over prescriptive steps. A prompt such as "think thoroughly" often produces better reasoning than a hand-written step-by-step plan.',
      },
    ],
  },
  {
    id: "core-d1-012",
    domain: "D1",
    objectives: ["O01"],
    scenario: "s1",
    question:
      "A customer writes in one message that their last invoice still charged a cancelled add-on, that loyalty points from two orders are missing, and that the delivery address of an upcoming order must change. In such multi-issue messages, 25% of customers have to write again. The transcripts show the first issue resolved in detail, the second answered in one sentence, and the third often not answered at all. How should the agent handle messages like this?",
    options: [
      "Resolve only the first issue, and tell the customer that the other issues will be handled in follow-up messages one at a time.",
      "Identify each request first, work on all of them at once with the customer's account details available to each, and answer everything in one reply.",
      "Route each issue to a separate specialist subagent without shared context, and send the customer one separate reply per issue.",
      "Keep handling the issues one after another, but end with a question asking whether anything else is still open.",
    ],
    correct: [1],
    explanation:
      "When a multi-issue message is handled as one long task, later issues get less attention or drop out. Making each request an explicit item, investigating them in parallel with the same customer context, and then combining the results into one reply ensures that every issue gets the same care and that the answers fit together. The customer receives a complete resolution instead of having to follow up.",
    optionExplanations: [
      "This stretches a solvable case over several exchanges and leaves the customer waiting for issues the agent could handle now.",
      "Explicit items, parallel investigation with shared context and one combined reply resolve all issues completely.",
      "Separate subagents without shared context repeat lookups, may contradict each other, and send the customer several disconnected answers.",
      "A closing question may catch a forgotten issue, but only after the customer notices; the uneven handling remains.",
    ],
    source: examGuideSource(
      "1.4",
      "Decomposing multi-concern customer requests into distinct items, then investigating each in parallel using shared context",
    ),
    docs: [
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote:
          "Independent, read-only operations are usually safe to run in parallel for lower latency.",
      },
    ],
  },
  {
    id: "core-d1-013",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s4",
    question:
      'Your codebase assistant always runs the same steps: Glob for candidate files, Read every match, Grep for related symbols, then answer. A question like "Which Node version does the build use?" triggers 38 tool calls and takes three minutes. A question like "How does a refund reach the ledger?" comes back incomplete, with the answer ending at the first module boundary. Engineers have added nine special cases to the sequence in two months. What is the better design?',
    options: [
      "Keep the sequence, but cap each run at ten tool calls, so that simple questions finish quickly and long runs are cut off in time.",
      "Give Claude the tools with clear descriptions and let it pick each next call from what it has found so far, stopping once it can answer.",
      'Route each question by keywords to one of several prebuilt sequences, for example "version" questions to a sequence for config files.',
      "Run the full sequence for every question across parallel subagents, so that long explorations finish in a fraction of the time.",
    ],
    correct: [1],
    explanation:
      "A fixed sequence decides in advance which tools run, so it wastes calls on simple questions and cannot follow a trail that crosses module boundaries; every new case adds another special case. When Claude chooses the next tool based on what it has learned so far, a version question needs one or two reads, while a question about the refund flow can follow imports as far as needed and stop when the answer is complete.",
    optionExplanations: [
      "A cap shortens simple runs, but it also cuts off the long investigations that need more calls, and the steps are still wrong for most questions.",
      "Model-driven tool selection adapts the work to each question instead of forcing every question through the same path.",
      "Keyword routing is still a set of pre-configured sequences; it multiplies the maintenance and fails for questions between the categories.",
      "Parallel subagents make the same unsuitable steps faster, but simple questions still cost dozens of calls and trails still end at module boundaries.",
    ],
    source: examGuideSource(
      "1.1",
      "model-driven decision-making (Claude reasons about which tool to call next based on context)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote:
          "Claude evaluates your prompt, calls tools to take action, receives the results, and repeats until the task is complete.",
      },
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote: "Claude evaluates the current state and determines how to proceed.",
      },
    ],
  },
  {
    id: "core-d1-014",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s3",
    question:
      'For the topic "remote work and employee wellbeing", the coordinator starts three search subagents with the same instruction: "Find the most relevant sources on this topic." Their outputs overlap heavily: 31 of 42 sources appear in at least two results, the analysis subagent processes the same studies twice, and reviewers note that whole kinds of evidence are missing. Each run costs about $2.40 in search and analysis. How should the coordinator delegate instead?',
    options: [
      "Run a single search subagent with three times the result limit, so that no two subagents can return the same source twice.",
      "Keep the three identical instructions, and remove duplicate sources after the searches before the analysis subagent receives them.",
      "Give each of the three subagents a different search engine, so that their results come from three independent indexes.",
      "Assign each subagent its own part of the scope, for example peer-reviewed studies, public agency data, and employer surveys.",
    ],
    correct: [3],
    explanation:
      "Three subagents with the same instruction search the same space and find the same sources, so most of the parallel work is wasted and areas no one was told to cover stay empty. When the coordinator divides the scope, by subtopic or by type of source, each subagent covers a distinct part, the overlap disappears, and kinds of evidence that were missing are covered deliberately. The parallel effort then adds breadth instead of duplicates.",
    optionExplanations: [
      "A single subagent avoids overlap but loses the parallelism, and nothing directs it toward the missing kinds of evidence.",
      "Removing duplicates afterwards saves analysis cost, but the searches remain redundant and the missing evidence is still not searched for.",
      "Different search engines tend to surface many of the same prominent sources (general experience, not from the guide), and none is directed to the gaps.",
      "Dividing the scope gives each subagent distinct ground, which removes duplication and closes coverage gaps by design.",
    ],
    source: examGuideSource(
      "1.2",
      "Partitioning research scope across subagents to minimize duplication",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote:
          "Research the authentication, database, and API modules in parallel using separate subagents",
      },
    ],
  },
  {
    id: "core-d1-015",
    domain: "D1",
    objectives: ["O18"],
    scenario: "s3",
    question:
      "Fact checkers sampling your research reports find that 18% of citations point to the wrong document or page, although the quoted statements themselves are accurate. The errors cluster in report paragraphs that combine findings from several analysis runs; paragraphs based on a single run are almost always correct. In the traces, each analysis run returns its findings to the coordinator as several paragraphs of prose. How should the hand-off from analysis to synthesis change?",
    options: [
      "Return each finding as a record with separate fields for the claim, the excerpt, the document name and the page.",
      "Ask the synthesis subagent to check every citation against the analysis text once more before it finalizes the report.",
      "Limit each report paragraph to findings from a single analysis run, so that combining never mixes up their sources.",
      "Have each analysis run return shorter paragraphs with one finding each, so that their sources are easier to keep apart.",
    ],
    correct: [0],
    explanation:
      "The errors appear where findings from several runs are combined: when sources are part of the prose, rewriting and merging can separate a statement from its document or page. Passing findings as structured records, with the claim and excerpt in their own fields and the document name and page in others, keeps each claim tied to its source through every step, while the synthesis can still rephrase and combine claims freely.",
    optionExplanations: [
      "Separating content from source metadata in structured fields preserves attribution when later agents rewrite or combine findings.",
      "A second check can catch some errors, but in prose the link between a statement and its source is already ambiguous to check against.",
      "This avoids the errors by giving up synthesis across runs, which is the point of the report.",
      "Shorter paragraphs help a little, but sources are still embedded in text and can still be separated when findings are merged.",
    ],
    source: examGuideSource(
      "1.3",
      "Using structured data formats to separate content from metadata",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "When tracking structured information (such as test results or task status), use JSON or other structured formats to make schema requirements explicit to Claude.",
      },
    ],
  },
  {
    id: "core-d1-016",
    domain: "D1",
    objectives: ["O24"],
    scenario: "s6",
    question:
      "Your legal team reviews supplier contracts against the same six points every time: term, termination, liability cap, data protection, payment terms and governing law. Auditors require every review to follow one six-section template with comparable depth in each section. Currently one agent receives the whole contract and all six points in a single prompt. Audits show that liability caps are missed in 14% of contracts, data protection gets two pages in some reviews and two lines in others, and the section order varies. How should the task be structured?",
    options: [
      "Let the agent draw up its own investigation plan for each contract and update it as it discovers new clauses and cross-references.",
      "Keep the single prompt, but describe each of the six points in much more detail, with examples of what to look for in each.",
      "Run six focused steps, one per point and each with its own prompt, then assemble the results into the auditors' template.",
      "Let a coordinator read the contract first and spawn subagents only for the points it judges relevant to this contract.",
    ],
    correct: [2],
    explanation:
      "The review is the same for every contract: six known points, one required template. A fixed chain of focused steps, one per point, gives each point consistent attention and produces the sections in the same order every time. Adaptive planning suits open-ended investigations, but here it would let the agent decide on depth and order, which is exactly the variation the auditors reject.",
    optionExplanations: [
      "An adaptive plan suits open-ended investigations; for a fixed checklist with a required template it reintroduces the variation.",
      "More detail helps, but one pass over six points still lets some points get less attention than others.",
      "A fixed chain of focused steps gives every point consistent depth and every review the same structure.",
      "Skipping points the coordinator considers irrelevant violates the requirement that every review covers all six.",
    ],
    source: examGuideSource("1.6", "prompt chaining for predictable multi-aspect reviews"),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Explicit prompt chaining (breaking a task into sequential API calls) is still useful when you need to inspect intermediate outputs or enforce a specific pipeline structure.",
      },
    ],
  },
  {
    id: "core-d1-017",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s4",
    question:
      'Yesterday you spent three hours in a named Claude Code session, "billing-audit", reading 60 files of the billing service and building a detailed map of how invoices are calculated. This morning, a colleague merged a small fix that touched two of those files: tax_rounding.py and invoice_totals.py. You want to continue the audit where you stopped. What is the most efficient reliable way to proceed?',
    options: [
      "Resume billing-audit and tell Claude that tax_rounding.py and invoice_totals.py changed, so that it re-reads and re-checks just those two files.",
      "Start a new session and give it a structured summary of yesterday's map, so that every file is analyzed again from the current code.",
      "Resume billing-audit and run /compact first, so that yesterday's long exploration takes up less context before you continue the audit.",
      "Use fork_session on billing-audit and let the fork re-explore the whole service, then compare its map with the original session.",
    ],
    correct: [0],
    explanation:
      "Most of yesterday's analysis is still valid: only two of 60 files changed. Resuming the named session keeps that valuable context, and telling Claude exactly which files changed lets it re-read and re-analyze those two instead of reasoning on outdated contents. Starting fresh with a summary is the better choice when most earlier results are stale, but here it would throw away three hours of still-valid work.",
    optionExplanations: [
      "Resuming keeps the valid context, and naming the changed files leads to a targeted re-analysis of exactly what is outdated.",
      "A fresh start with a summary fits when most earlier results are stale; here it repeats work on 58 unchanged files.",
      "Compacting saves context, but Claude still does not know that two files changed and will rely on their old contents.",
      "fork_session is for exploring divergent approaches; a full re-exploration repeats work and still needs a comparison afterwards.",
    ],
    source: examGuideSource(
      "1.7",
      "Informing a resumed session about specific file changes for targeted re-analysis",
    ),
    docs: [
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote:
          "Resume a specific session by ID or name, or show an interactive picker to choose a session.",
      },
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote: "You can resume a named session with claude --resume <name>.",
      },
    ],
  },
  {
    id: "core-d1-018",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s2",
    question:
      "In a Claude Code session you have spent an hour analyzing how the public API paginates results: which endpoints use offsets, which use cursors, and which clients depend on each. The team now wants to compare two designs, one cursor scheme for all endpoints and a hybrid that keeps offsets for the admin API. Last time the team compared two designs one after the other in a single session, the second design quietly reused assumptions the first had introduced, which skewed the comparison. How should you set up the comparison this time?",
    options: [
      "Explore both designs one after another in the current session, but tell Claude before the second one to ignore the first design.",
      "Open two new sessions and repeat the hour of analysis in each, so that both designs start from a completely clean context.",
      "Fork the current session twice, once per design, so that each exploration continues on its own from the shared analysis.",
      "Save the analysis as a summary file, then explore both designs in one new session that starts from that summary.",
    ],
    correct: [2],
    explanation:
      "Both designs should start from the same hour of analysis, but neither exploration should see the other. Forking the session creates two branches that both contain the full analysis and then continue separately, so assumptions from one design cannot leak into the other. Telling Claude to ignore earlier reasoning does not remove it from the context, and new sessions would repeat the analysis twice.",
    optionExplanations: [
      "An instruction to ignore the first design does not remove its reasoning from the context, which is how the skew happened last time.",
      "Clean sessions keep the explorations apart, but they repeat the whole analysis twice and may reach a different baseline.",
      "Forking from the shared analysis gives both designs the same starting point while keeping their explorations independent.",
      "A summary preserves the analysis, but exploring both designs in one session repeats last time's problem.",
    ],
    source: examGuideSource("1.7", "Using fork_session to create parallel exploration branches"),
    docs: [
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote:
          "Forking creates a new session that starts with a copy of the original's history but diverges from that point.",
      },
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote:
          "Use a fork when any other subagent would need too much background to be useful, or when you want to try several approaches in parallel from the same starting point.",
      },
    ],
  },
  {
    id: "core-d1-019",
    domain: "D1",
    scenario: "s4",
    question:
      'Your release agent has the tools run_test_suite and deploy_to_production. The release policy says a commit may only be deployed after the full test suite has passed for exactly that commit. The system prompt states this, yet in the last quarter three deployments went out without a test run, each time after an engineer wrote something like "urgent, the fix is trivial". Deployments must remain self-service for engineers. What is the most appropriate change?',
    options: [
      "Have the agent ask the engineer to confirm that the tests passed for this commit, and deploy only after the engineer has confirmed it.",
      "Require a second engineer to approve every deployment in the chat before the agent may call deploy_to_production.",
      "Add a check before deploy_to_production that warns the engineer when no passing test run exists for the commit, but lets them continue if they insist.",
      "Block deploy_to_production in code unless run_test_suite has passed for the same commit, and return a clear reason when it is blocked.",
    ],
    correct: [3],
    explanation:
      "The policy has to hold every time, including under pressure, and instructions in the prompt have a non-zero failure rate, as the three incidents show. A programmatic prerequisite that blocks the deploy tool until a passing test run for the same commit exists makes skipping impossible, while engineers can still deploy on their own whenever the tests pass. A confirmation, a warning that can be overridden or a second approval either relies on people under the same pressure or gives up self-service.",
    optionExplanations: [
      "A confirmation shifts the check to the engineer, who was the one under pressure in all three incidents; it is not enforced.",
      "A second approval adds safety but removes self-service, and a human can still approve a deploy without tests.",
      "A warning runs at the right moment, but an engineer under pressure can override it, which is exactly how the three incidents happened.",
      "A prerequisite enforced in code guarantees the test run for the exact commit and keeps deployments self-service.",
    ],
    source: examGuideSource(
      "1.4",
      "Implementing programmatic prerequisites that block downstream tool calls until prerequisite steps have completed",
    ),
    docs: [
      {
        label: "Claude Code docs: Hooks guide",
        url: "https://code.claude.com/docs/en/hooks-guide.md",
        quote:
          "which gives you deterministic control: certain actions always happen rather than relying on the LLM to choose to run them.",
      },
      {
        label: "Claude Code docs: Hooks reference",
        url: "https://code.claude.com/docs/en/hooks.md",
        quote: "To prevent or modify a tool call before it runs, use a PreToolUse hook instead.",
      },
    ],
  },
  {
    id: "core-d1-020",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s3",
    question:
      "To save time, your research subagents were allowed to call each other directly: the analysis subagent asks the search subagent for more sources, and the synthesis subagent asks the analysis subagent for clarifications. Since then, the coordinator's logs no longer explain why a report contains what it does, the same searches run several times per task, and errors from the search subagent sometimes disappear without trace. You need to debug and control the system again. What should you change?",
    options: [
      "Keep the direct calls, but have every subagent write a detailed log of each call it makes and receives to a shared log file.",
      "Remove the direct calls and let every request between subagents go through the coordinator, which decides, delegates and records it.",
      "Replace the direct calls with a shared message board that every subagent can read and post requests to whenever it needs something.",
      "Keep the direct calls, but add a shared cache of search results that every subagent checks before it starts a new search.",
    ],
    correct: [1],
    explanation:
      "When subagents talk to each other directly, no single component sees the whole flow, so behavior cannot be traced, duplicate work goes unnoticed and errors can vanish between agents. Routing all requests through the coordinator restores one place where information flow is decided and recorded and where errors are handled consistently. The coordinator can also see that a search has already been run and reuse its result.",
    optionExplanations: [
      "Logs improve visibility, but nobody controls the flow, so duplicate searches and inconsistent error handling remain.",
      "Central routing through the coordinator gives observability, consistent error handling and control over what each agent receives.",
      "A shared board spreads the same uncontrolled communication to everyone and makes the flow even harder to follow.",
      "A cache removes duplicate searches, but the flow still cannot be traced and errors can still disappear between agents.",
    ],
    source: examGuideSource(
      "1.2",
      "Routing all subagent communication through the coordinator for observability",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "the subagent does that work in its own context and returns only the summary.",
      },
    ],
  },
  {
    id: "core-d1-021",
    domain: "D1",
    objectives: ["O01"],
    scenario: "s1",
    question:
      'To answer "Where are my three orders?", Claude used to request three lookup_order calls in one response, and multi-order questions took about four seconds. Last sprint the loop was changed to append each tool result as a separate user message, in completion order, before the next API call. Since then, traces show Claude increasingly requesting one lookup per turn, and multi-order questions take three to four times as long. What should you change in the loop?',
    options: [
      "Add an instruction to the system prompt asking Claude to always look up all mentioned orders at once in one single turn.",
      "Keep the separate messages per result, but add a short summary of all results to the last of them before the next API call.",
      "Return all results of one response together in a single user message, with one tool_result block per requested call.",
      "Replace the per-order lookups with a lookup_orders tool that accepts a list of order IDs and returns all of them together.",
    ],
    correct: [2],
    explanation:
      "When Claude requests several tools in one response, the loop should answer with all tool results in one user message, one result block per call. Spreading the results over separate messages breaks that pattern, and the docs warn that it reduces parallel tool use, which is what the traces show after the change. Keeping the results together lets Claude continue to batch independent lookups in one turn and keeps round trips low.",
    optionExplanations: [
      "The instruction fights the symptom; as long as the loop returns results in separate messages, parallel calls keep declining.",
      "A summary adds information, but it keeps the separate messages that caused the decline.",
      "One message with all results matches how Claude expects parallel tool results and keeps parallel calls working.",
      "A batch tool can help for this one case, but every other set of independent calls would still suffer from the changed loop.",
    ],
    source: examGuideSource(
      "1.1",
      "How tool results are appended to conversation history so the model can reason about the next action",
    ),
    docs: [
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote: "all tool results together in a single user message",
      },
    ],
  },
  {
    id: "core-d1-022",
    domain: "D1",
    objectives: ["O06"],
    scenario: "s3",
    question:
      'Your coordinator runs in the default permission mode with no canUseTool callback, and is configured with allowed_tools=["WebSearch", "Read"] and an agents parameter that defines search, analysis and synthesis subagents, each with a clear description and prompt. In every trace, the coordinator runs all searches itself, reads the documents itself and writes the report on its own; no subagent is ever started. What is the most likely cause?',
    options: [
      "The tool that starts subagents (Agent, formerly Task) is missing from the coordinator's allowed tools, so its delegation calls are never approved.",
      "The subagent descriptions are too short, so the coordinator does not recognize when one of them would fit the task better.",
      "The coordinator's system prompt does not tell it to delegate, so it prefers to do the work with the tools it already has.",
      "The subagents have no tools of their own, so the coordinator decides that they could not complete their tasks anyway.",
    ],
    correct: [0],
    explanation:
      "Subagents are started through a dedicated tool, called Task in the guide and Agent in current Claude Code. A coordinator whose allowed tools omit it has no working way to delegate, so it does everything itself with the tools it has, exactly as the traces show. Adding the tool to the coordinator's allowed tools restores delegation; descriptions and prompts only matter once delegation is possible. Note: in the current Agent SDK docs, allowed_tools auto-approves the listed tools, and tools not listed still exist but need approval through the permission mode or a callback.",
    optionExplanations: [
      "Without the spawning tool among its allowed tools, nothing approves the coordinator's delegation calls, so no subagent starts, which matches the traces.",
      "Descriptions influence which subagent is chosen, but here none is ever started, even though they are described clearly.",
      "A delegation instruction cannot work while the tool that performs delegation is never approved for the coordinator.",
      "Subagents without tools inherit the available tools by default, and the coordinator never gets as far as considering them.",
    ],
    source: examGuideSource(
      "1.3",
      'the requirement that allowedTools must include "Task" for a coordinator to invoke subagents',
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote: "Claude invokes subagents through the Agent tool.",
      },
      {
        label: "Agent SDK docs: Permissions",
        url: "https://code.claude.com/docs/en/agent-sdk/permissions.md",
        quote:
          "Other tools not listed here still exist, and calls to them that need approval fall through to the permission",
      },
    ],
  },
  {
    id: "core-d1-023",
    domain: "D1",
    objectives: ["O05"],
    scenario: "s4",
    question:
      'Your code-review subagent should only read code and report findings. Its AgentDefinition was copied from a minimal example and given a description and a detailed prompt that says "Never modify files". In two of the last 40 runs it "helpfully" applied its own suggested fixes, once with Edit and once with a Bash sed command, and one of those changes broke the build. It needs to read, search and list files to do its job. What is the best fix?',
    options: [
      'Repeat "Never modify files" at the start and end of the subagent\'s prompt and add an example of a review that only reports findings.',
      "Add Edit to the subagent's disallowed tools, so that the tool it used most often for unwanted changes is removed from its tool set.",
      "Ask the coordinator to check every subagent result for file changes and to revert them before the review is passed on.",
      "Give the subagent's definition an explicit list of tools containing only Read, Grep and Glob, so it has nothing that can change files.",
    ],
    correct: [3],
    explanation:
      "A subagent definition without a tools list inherits all tools available to subagents, including the ones that change files, and a prompt instruction only makes misuse less likely. Restricting the AgentDefinition to the tools the role needs, here Read, Grep and Glob, makes changes impossible for this subagent while it keeps everything it needs for reviewing. Removing a single tool leaves other ways to change files, as the Bash incident shows.",
    optionExplanations: [
      "Stronger wording lowers the rate but cannot guarantee it, and the subagent still has the tools to change files.",
      "Removing Edit closes one path, but Write and Bash remain available, and one of the incidents already used Bash.",
      "Reverting afterwards is fragile and comes too late if anything runs on the changed files in the meantime.",
      "An explicit list limited to the role's needs prevents changes technically while keeping what it needs to review.",
    ],
    source: examGuideSource(
      "1.3",
      "The AgentDefinition configuration including descriptions, system prompts, and tool restrictions for each subagent type",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "Array of tool names available to this agent; listing one doesn't pre-approve it. If omitted, inherits every tool available to subagents",
      },
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "subagents can be limited to specific tools, reducing the risk of unintended actions",
      },
    ],
  },
  {
    id: "core-d1-024",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s2",
    question:
      "After resuming yesterday's named session, Claude explains the payment flow using the old signature of charge_card(), which a teammate changed this morning. What should you have done when resuming?",
    options: [
      "Run /compact right after resuming to shrink yesterday's context.",
      "Tell Claude which files changed since yesterday, so it re-reads them.",
      "Start a new session without any summary of yesterday's work.",
      "Fork the session and continue the explanation in the fork.",
    ],
    correct: [1],
    explanation:
      "A resumed session still holds yesterday's file contents, so Claude reasons from them unless it learns that something changed. Telling it which files were modified since then lets it re-read exactly those and correct its picture, while the rest of yesterday's still-valid analysis is kept. Compacting, forking or starting over without a summary either keep the stale content or throw away useful work.",
    optionExplanations: [
      "Compacting shrinks the old context but keeps the outdated signature in it.",
      "Naming the changed files lets Claude re-read them and keeps the rest of the valid analysis.",
      "A fresh session without a summary loses all of yesterday's work instead of fixing one stale part.",
      "A fork inherits the same outdated file contents.",
    ],
    source: examGuideSource(
      "1.7",
      "The importance of informing the agent about changes to previously analyzed files when resuming sessions after code modifications",
    ),
  },
  {
    id: "core-d1-025",
    domain: "D1",
    objectives: ["O04"],
    scenario: "s3",
    question:
      'Your coordinator tells the analysis subagent: "Open each PDF, read pages 1 to 5, extract the first table, summarize it in three bullets." For reports whose key figures are in appendices, it returns irrelevant results. What should change?',
    options: [
      "Add a step: also read the last five pages of each PDF.",
      "State what the analysis must find and how to judge relevance.",
      "Let the subagent read every page of every PDF in full.",
      "Have the coordinator extract all tables itself instead.",
    ],
    correct: [1],
    explanation:
      "The fixed steps assume where the important data sits, so the subagent dutifully extracts the wrong table whenever a report is structured differently. Telling it what the analysis has to deliver and how to judge relevance lets it look wherever the key figures actually are. Adding more fixed steps or reading everything only shifts the problem or wastes effort.",
    optionExplanations: [
      "One more fixed step covers this layout but fails for the next report structured differently.",
      "A goal and quality criteria let the subagent adapt to each document's structure.",
      "Reading everything costs far more and still does not tell the subagent what matters.",
      "Pulling the work back into the coordinator defeats the delegation and overloads its context.",
    ],
    source: examGuideSource(
      "1.3",
      "Designing coordinator prompts that specify research goals and quality criteria rather than step-by-step procedural instructions",
    ),
  },
  {
    id: "core-d1-026",
    domain: "D1",
    objectives: ["O06"],
    scenario: "s3",
    question:
      "Your coordinator passes the analysis subagent a list of local PDF paths to analyse. Reviewers notice that its findings cite web articles instead of the PDFs. In the traces, the analysis subagent calls WebSearch with each document's title and summarizes the search results; it never calls Read, and the PDFs are readable from the agent's working directory. The coordinator's prompt clearly says to analyse the provided files. What should you check first?",
    options: [
      "The analysis subagent's description, since a vague description can make the coordinator send it tasks that suit another subagent better.",
      "The coordinator's prompt to the subagent, since a stronger instruction to use only the provided files would stop the web searches.",
      "The tool list in the analysis subagent's AgentDefinition, since a definition copied from the search subagent may not include Read.",
      "The coordinator's own tools, since the coordinator could read the PDFs itself and pass their full text to the subagent instead.",
    ],
    correct: [2],
    explanation:
      "The subagent receives the right task and the right paths, yet never reads a file and falls back to the tools it has. That pattern points to its own configuration: an AgentDefinition whose tool list lacks Read, for example because it was copied from the search subagent, leaves web search as the only way to do the job. Checking and fixing the tool list addresses the cause; stronger prompts cannot give the subagent a tool it does not have.",
    optionExplanations: [
      "The routing is fine: the analysis subagent does receive the analysis tasks, so its description is not the problem here.",
      "The prompt already says to use the files; an instruction cannot make up for a tool the subagent does not have.",
      "A tool list without Read explains why the subagent never opens the files and falls back to web search.",
      "Moving the reading into the coordinator works around the misconfiguration and loads every PDF into the coordinator's context.",
    ],
    source: examGuideSource(
      "1.3",
      "The AgentDefinition configuration including descriptions, system prompts, and tool restrictions for each subagent type",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "Array of tool names available to this agent; listing one doesn't pre-approve it. If omitted, inherits every tool available to subagents",
      },
    ],
  },
  {
    id: "core-d1-027",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s4",
    question:
      "After a release with 40 commits, p95 latency at checkout rose from 300 ms to 1.9 s. Your agent investigates with a fixed chain: summarize every commit, summarize every configuration change, then write a report. Runs take 50 minutes, and the reports list all 40 changes with equal weight but name no cause. In one run, a dropped database index appeared only as a side remark in a commit summary. How should the investigation be structured?",
    options: [
      "Add a ranking step to the chain that orders all commit and configuration summaries by their likely impact on latency before the report is written.",
      "Let the agent start from where the extra time is spent, create follow-up tasks for the parts that show the slowdown, and revise its plan as each finding narrows the cause.",
      "Run the commit summaries and the configuration summaries in parallel subagents, so that the chain finishes sooner and the report is ready earlier.",
      "Pass the trace of a slow checkout request to the report step, so that the report can link each of the 40 changes to the slow spans.",
    ],
    correct: [1],
    explanation:
      "Finding the cause of a regression is open-ended: which component to look at next depends on what the last step found. A fixed chain treats all 40 changes alike and cannot follow a lead, so the decisive detail drowns in summaries. Starting from the observed symptom and generating subtasks from each intermediate finding focuses the effort on the slow path. Adding a ranking step or a trace at the end still processes every change in the same fixed order.",
    optionExplanations: [
      "Ranking at the end still summarizes every change first and cannot follow a lead found along the way.",
      "An adaptive plan that generates subtasks from each finding fits an open-ended investigation like this.",
      "Parallel subagents make the run faster but produce the same unfocused summaries.",
      "The trace is the right evidence, but at the end of the chain it cannot steer which parts get investigated.",
    ],
    source: examGuideSource(
      "1.6",
      "The value of adaptive investigation plans that generate subtasks based on what is discovered at each step",
    ),
  },
  {
    id: "core-d1-028",
    domain: "D1",
    objectives: ["O24"],
    scenario: "s5",
    question:
      "Last quarter you split your CI code review into one pass per changed file, and per-file feedback became consistent. This month, four changes still broke staging: in one, a field in an API response model was renamed in one file while two consumers in other files still read the old name. Each per-file pass approved its own file. The per-file feedback quality must stay as it is. How should you change the review?",
    options: [
      "Return to a single review pass over all changed files, so that the reviewer sees a renamed field and its consumers together.",
      "Give each per-file pass the full contents of all other changed files as extra context, so that it can check its file against them.",
      "Add a rule to every per-file prompt that flags any renamed field or changed signature as a possible breaking change for human review.",
      "After the per-file passes, run one more pass that receives each file's interface changes and checks them against each other.",
    ],
    correct: [3],
    explanation:
      "Per-file passes see one file at a time, so problems that only exist between files, like a rename and its stale consumers, are invisible to each of them. A separate integration pass that compares the interface changes across files closes this gap and leaves the per-file passes untouched. Loading all files into every pass, or returning to one large pass, brings back the diluted attention that the split removed.",
    optionExplanations: [
      "A single pass over everything gives up the consistent per-file feedback the team wants to keep.",
      "Loading all other files into every pass dilutes each pass's attention and multiplies the input size.",
      "Flagging every rename creates noise for safe renames and still does not check whether consumers were updated.",
      "A cross-file integration pass catches mismatches between files without changing the per-file passes.",
    ],
    source: examGuideSource(
      "1.6",
      "Splitting large code reviews into per-file local analysis passes plus a separate cross-file integration pass to avoid attention dilution",
    ),
  },
  {
    id: "core-d1-029",
    domain: "D1",
    objectives: [],
    scenario: "s4",
    question:
      "Your codebase agent's loop stops after 8 iterations, a cap chosen when most tasks needed three to five tool calls. Since the agent was pointed at a much larger monorepo, 22% of its answers end mid-investigation with a partial explanation; in those runs, the trace shows that Claude had just requested another Grep or Read when the loop ended. A teammate proposes raising the cap to 30. Runaway loops must still be prevented. How should the loop decide when to stop?",
    options: [
      "Stop when Claude ends its turn instead of asking for tools, and keep a high cap only as a safeguard that flags incomplete runs.",
      "Raise the cap to 30 iterations, so that tasks in the larger monorepo have enough room to finish before the loop stops them.",
      'Instruct Claude to write "TASK COMPLETE" in its final message and end the loop as soon as that phrase appears in a response.',
      "After every iteration, ask a second, cheaper model whether the task looks finished, and stop the loop when it says yes.",
    ],
    correct: [0],
    explanation:
      "Claude signals through stop_reason whether it needs another tool result or has finished, so the loop should follow that signal: continue on tool use, stop at the end of the turn. A fixed cap as the main stopping rule cuts off tasks that legitimately need more steps, whatever its value. A cap still has a place as a safety net against runaway loops, as long as hitting it is reported as an incomplete run. Text phrases and judge models guess at what stop_reason already states.",
    optionExplanations: [
      "Following stop_reason ends the loop when Claude is done, and a high cap that flags incompletion still guards against runaway loops.",
      "A bigger cap is still an arbitrary limit that will cut off the next, larger task.",
      "A phrase in the text is a natural-language signal the model may omit or produce early.",
      "A judge model adds cost and guesses at completion that stop_reason already reports.",
    ],
    source: examGuideSource(
      "1.1",
      'Implementing agentic loop control flow that continues when stop_reason is "tool_use" and terminates when stop_reason is "end_turn"',
    ),
    docs: [
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote: 'Repeat from step 2 while `stop_reason` is `"tool_use"`.',
      },
    ],
  },
  {
    id: "core-d1-030",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      "Your support agent's process_refund call is blocked in code until get_customer has returned a verified customer. A review of 3,000 refunds found 9 that went to orders of a different account than the one verified. In each case, a verified customer asked about a family member's order, gave its order number, and the agent refunded it. Policy says refunds may only go to orders of the verified account. What should you change?",
    options: [
      "Have get_customer also return the verified customer's order list, so that the agent can check ownership before it refunds.",
      "Require get_customer to be called again right before every refund, so that verification is always fresh when money is moved.",
      "Extend the code check so that process_refund is also blocked unless the order belongs to the customer ID that verification returned.",
      "Escalate every refund to a human agent whenever the conversation mentions a family member or any other person.",
    ],
    correct: [2],
    explanation:
      "The gate guarantees that someone was verified, but not that the refunded order belongs to that person, which is what the policy requires. Checking the order's owner against the verified customer ID in the same code gate closes the gap deterministically. Giving the agent the order list still leaves the check to the agent, verifying the same person again does not check ownership, and keyword-based escalation misses cases where nobody mentions another person.",
    optionExplanations: [
      "The order list helps the agent check, but the check still depends on the agent and can be skipped.",
      "Fresh verification confirms the same customer again but still does not check whose order is refunded.",
      "Tying the gate to the order's owner enforces exactly what the policy demands.",
      "Keyword-based escalation floods humans with harmless cases and misses those that mention no one.",
    ],
    source: examGuideSource(
      "1.4",
      "Implementing programmatic prerequisites that block downstream tool calls until prerequisite steps have completed (e.g., blocking process_refund until get_customer has returned a verified customer ID)",
    ),
  },
  {
    id: "core-d1-031",
    domain: "D1",
    objectives: [],
    scenario: "s4",
    question:
      "Your developer agent has a PreToolUse hook that denies force pushes to the main branch; the self-hosted Git server offers no branch protection. When the hook fires, the agent receives a denial with no further text. Traces show the agent then retrying with other spellings such as git push -f and git push origin +main, all denied, and finally telling engineers that the push failed because of a network problem. Engineers want the agent to push its work to a feature branch and open a pull request instead. What should you change?",
    options: [
      "Extend the hook's pattern list to cover every spelling of a force push, so that no variant of the command can get through.",
      "Add a rule to the system prompt that force pushes to main are not allowed and that the agent should open a pull request instead.",
      "Have the hook's denial state the reason, that main accepts no force pushes, and tell the agent to push a feature branch and open a pull request.",
      "Have the hook rewrite the denied command into a push to a new feature branch, so that the push succeeds without the agent noticing.",
    ],
    correct: [2],
    explanation:
      "The hook already guarantees that nothing reaches main, but a bare denial leaves the agent guessing, so it tries variants and invents an explanation. A denial that states the rule and the permitted alternative turns the block into a redirect: the agent understands why and switches to the intended workflow. More patterns keep blocking without guidance, a prompt rule does not explain the denial it meets, and silently rewriting the command leaves the agent reporting the wrong branch.",
    optionExplanations: [
      "More patterns are fine but still give the agent no reason or alternative, so it keeps retrying and misreporting.",
      "A prompt rule helps sometimes, but the denial the agent receives still explains nothing.",
      "A denial with reason and alternative keeps the guarantee and steers the agent to the intended workflow.",
      "The push lands somewhere, but the agent reports the wrong branch and never opens a pull request.",
    ],
    source: examGuideSource(
      "1.5",
      "Implementing tool call interception hooks that block policy-violating actions (e.g., refunds exceeding $500) and redirect to alternative workflows (e.g., human escalation)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote: "permissionDecisionReason` tells the model why.",
      },
    ],
  },
  {
    id: "core-d1-032",
    domain: "D1",
    objectives: ["O05"],
    scenario: "s3",
    question:
      "Your coordinator spawns a fact-check subagent to verify the 20 key claims of a draft report against the cited source documents. Its prompt contains the whole coordinator conversation so far, about 90,000 tokens of search results, drafts and reviewer comments, and its definition lists no tools. In recent runs it rewrote report sections, ran new web searches, and checked only 11 of the 20 claims. What should you change?",
    options: [
      "Add a sentence to the subagent's prompt saying that it must only check claims and must never edit the report or search the web.",
      "Define it with only Read and a fact-checking system prompt, and pass it just the 20 claims with their sources.",
      "Remove Write and WebSearch from its definition, but keep passing the full coordinator conversation so that it has all the context.",
      "Let the coordinator check the 20 claims itself, so that no subagent receives more context or tools than it actually needs.",
    ],
    correct: [1],
    explanation:
      "The subagent drifts because nothing confines it to its role: without a tool list it inherits every tool, and a prompt full of drafts and comments invites it to work on them. Restricting its tools, giving it a role-specific system prompt and passing only the claims and sources keeps it on task and its attention on the 20 claims. Removing two tools alone leaves the oversized context, and moving the work into the coordinator loads its context instead.",
    optionExplanations: [
      "A prompt instruction does not remove the tools or the distracting context.",
      "Scoped tools, a role-specific system prompt and a focused task prompt constrain the subagent to fact-checking.",
      "Fewer tools stop the edits and searches, but the 90,000 tokens of unrelated context remain.",
      "The coordinator would carry the checking work and its context itself, giving up the benefit of a focused subagent.",
    ],
    source: examGuideSource(
      "1.3",
      "The AgentDefinition configuration including descriptions, system prompts, and tool restrictions for each subagent type",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "Array of tool names available to this agent; listing one doesn't pre-approve it. If omitted, inherits every tool available to subagents",
      },
    ],
  },
  {
    id: "core-d1-033",
    domain: "D1",
    objectives: ["O05"],
    scenario: "s3",
    question:
      "Your research system's three subagents for web search, document analysis and synthesis all share one system prompt: \"You are a helpful research assistant.\" Each receives its task through the coordinator's prompt. The coordinator's merging step fails in 15% of runs because outputs vary: the search subagent sometimes writes a finished summary instead of a source list, and the analysis subagent sometimes drafts report sections. The task prompts already describe each task clearly. What should you change?",
    options: [
      "Add a merging step to the coordinator that accepts any output shape and converts summaries and drafts back into source lists and findings.",
      "Add the expected output format for all three roles to the shared system prompt, so that every subagent knows what each of the others returns.",
      "Give each subagent its own system prompt that defines its role, what lies outside it, and the exact shape of the output it returns.",
      "Restrict each subagent's tools to those of its role, so that the search subagent cannot read documents or draft report text.",
    ],
    correct: [2],
    explanation:
      "A generic shared system prompt tells none of the subagents what its job is or what it must hand back, so each one drifts toward producing the finished report itself. A role-specific system prompt that sets the scope and the output contract constrains every subagent to its part of the pipeline. Repairing outputs in the coordinator treats the symptom, tool restrictions do not define the output, and one shared prompt mixes every role's contract into each agent's instructions.",
    optionExplanations: [
      "Repairing outputs afterwards adds fragile code and leaves the subagents unconstrained.",
      "A shared prompt that mixes every role's output contract leaves each subagent to work out which contract applies to it.",
      "Role-specific system prompts with scope and output contract keep each subagent to its designated job.",
      "Tool restrictions limit what a subagent can do, but the drift here is in the shape of what it returns.",
    ],
    source: examGuideSource(
      "1.3",
      "The AgentDefinition configuration including descriptions, system prompts, and tool restrictions for each subagent type",
    ),
  },
  {
    id: "core-d1-034",
    domain: "D1",
    objectives: ["O05"],
    scenario: "s3",
    question:
      'Early in a session, the client tells your coordinator: only sources from 2023 to 2025, no vendor blogs, and figures in euros. The coordinator confirms this and then delegates searches with prompts such as "Find sources on heat pump adoption in Germany." The final report cites a 2019 study and two vendor blogs and gives prices in dollars. The coordinator\'s own summaries respect all three constraints, and other clients set different constraints. What is the most effective fix?',
    options: [
      "Have the coordinator write the client's constraints into every task prompt it sends to a subagent, along with the topic to research.",
      "Pass the subagents the coordinator's complete conversation history, so that they see everything the client has said in this session.",
      "Have the coordinator filter the subagents' results afterwards and remove every source and figure that violates one of the constraints.",
      "Add the three constraints to each subagent's system prompt, so that they apply automatically in every run of the research system.",
    ],
    correct: [0],
    explanation:
      "Subagents do not inherit the coordinator's conversation; they know only what their task prompt tells them. The constraints were agreed in the coordinator's history and never passed on, so the subagents searched without them. Stating the constraints in each task prompt gives every subagent what it needs to search correctly the first time. Filtering afterwards wastes searches and can leave gaps, the full history floods each subagent with unrelated context, and system prompts would fix one client's constraints for all future runs.",
    optionExplanations: [
      "Including the session's constraints in each task prompt is the only way the subagents learn them.",
      "The full history adds a lot of unrelated context when only three constraints are needed.",
      "Filtering afterwards discards wasted work and may leave topics without valid sources.",
      "System prompts apply to every run, but these constraints belong to this client's session.",
    ],
    source: examGuideSource(
      "1.3",
      "That subagent context must be explicitly provided in the prompt—subagents do not automatically inherit parent context or share memory between invocations",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "The only content you pass from parent to subagent is the Agent tool's prompt string",
      },
    ],
  },
  {
    id: "core-d1-035",
    domain: "D1",
    objectives: ["O06"],
    scenario: "s3",
    question:
      "You added a statistics subagent to the research system's agents configuration, with the description \"Helper agent\", a detailed prompt for checking numerical claims, and the tools it needs. The coordinator has the tool for starting subagents. In two weeks of traces, it delegated to the statistics subagent twice out of 140 runs; otherwise it checked numbers itself, often wrongly. New subagents are added every few weeks, and the team does not want to edit the coordinator's prompt for each one. How should you fix the wiring?",
    options: [
      "Add a paragraph to the coordinator's system prompt that lists every subagent and tells it to delegate numerical checks to the statistics subagent.",
      "Give the statistics subagent more tools, such as web search, so that it becomes the most capable choice for any task that involves numbers.",
      "Assign the statistics subagent a stronger model, so that its checks become accurate enough to be worth delegating to it.",
      "Rewrite the statistics subagent's description to state what it does and when to use it, for example to verify figures, percentages and growth rates.",
    ],
    correct: [3],
    explanation:
      "The coordinator decides whom to delegate to mainly from the subagents' descriptions, and \"Helper agent\" gives it no reason to pick this one for numerical checks. A description that says what the subagent does and when to use it connects the right tasks to it. A list in the coordinator's prompt would need an edit for every new subagent, more tools do not make the purpose clearer, and a stronger model improves the checks but not the routing.",
    optionExplanations: [
      "A list in the coordinator's prompt must be edited for every new subagent, which the team wants to avoid.",
      "Extra tools make the subagent broader, not easier to match to numerical checks.",
      "A stronger model improves the checks it runs, but the coordinator still has no reason to delegate to it.",
      "A specific description tells the coordinator when this subagent is the right choice.",
    ],
    source: examGuideSource(
      "1.3",
      "The AgentDefinition configuration including descriptions, system prompts, and tool restrictions for each subagent type",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote: "description tells Claude when to use this subagent",
      },
    ],
  },
  {
    id: "core-d1-036",
    domain: "D1",
    objectives: ["O06"],
    scenario: "s3",
    question:
      "You defined three AgentDefinitions in code and allowed the Agent tool, but the coordinator never delegates to them; asked, it names only a general-purpose helper and none of your three. What is the most likely cause?",
    options: [
      "The subagents' descriptions are too vague to be selected.",
      "The definitions were never passed in the coordinator's agents option.",
      "The coordinator's system prompt does not mention the subagents.",
      "The definitions do not list any tools for the subagents.",
    ],
    correct: [1],
    explanation:
      "The coordinator does not know your three subagents at all, so they were never registered: definitions in code only take effect when they are passed to the coordinator's query through the agents option. Vague descriptions or a silent system prompt would lead to poor routing, not to missing subagents, and a definition without a tool list inherits the available tools.",
    optionExplanations: [
      "Vague descriptions cause wrong or rare delegation, but the subagents would still be listed.",
      "Definitions that are not passed in the agents option are invisible to the coordinator.",
      "The system prompt does not register subagents; the agents option does.",
      "Without a tool list a subagent inherits the available tools; it would still exist.",
    ],
    source: examGuideSource(
      "1.3",
      "The AgentDefinition configuration including descriptions, system prompts, and tool restrictions for each subagent type",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote: "Define subagents directly in your code using the `agents` parameter.",
      },
    ],
  },
  {
    id: "core-d1-037",
    domain: "D1",
    objectives: ["O01"],
    scenario: "s1",
    question:
      'Since last month\'s release, customer messages with several independent requests, such as a voucher balance, a delivery slot and a loyalty tier, take about 14 seconds instead of 5. The traces show one tool call per response: get_voucher, then get_delivery_slots, then get_loyalty_tier, each in its own round trip, and every response ends with stop_reason "tool_use" and a complete tool_use block. The release notes list a new support FAQ in the system prompt, a newer model version, and request settings copied from a debugging script. What is the most likely cause?',
    options: [
      "The longer system prompt with the FAQ makes each round trip slower, so the three sequential calls add up to the extra seven seconds.",
      "The newer model version reasons more carefully and therefore prefers to wait for each result before it requests the next lookup.",
      "The copied request settings disable parallel tool use, so Claude can request at most one tool per response even for independent lookups.",
      "The copied settings lower max_tokens so far that each response has room for only one tool_use block, so further lookups move to later turns.",
    ],
    correct: [2],
    explanation:
      "The three lookups do not depend on each other, so Claude would normally request them in one response and get all results back in a single round trip. A trace with exactly one call per response for independent lookups points to a setting that limits tool use to one call per turn, which matches settings copied from a debugging script. A longer prompt slows each call slightly but does not change their number, and the complete tool_use blocks rule out a token limit cutting responses short. In the API, the setting is disable_parallel_tool_use inside tool_choice.",
    optionExplanations: [
      "A longer prompt adds some latency per call but does not turn one round trip into three.",
      "The model version does not explain why independent lookups are suddenly never combined.",
      "Disabling parallel tool use forces one call per response, which matches the trace and the release notes.",
      "Every response ends normally with a complete tool_use block, so nothing is being cut off by a token limit.",
    ],
    source: examGuideSource(
      "1.4",
      "Decomposing multi-concern customer requests into distinct items, then investigating each in parallel using shared context before synthesizing a unified resolution",
    ),
    docs: [
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote: "Parallel tool use is on by default.",
      },
    ],
  },
  {
    id: "core-d1-038",
    domain: "D1",
    objectives: ["O04"],
    scenario: "s3",
    question:
      'Your coordinator switched its search subagents from step-by-step instructions to goals such as "Find the strongest evidence on rural broadband adoption since 2022." Coverage improved noticeably. But when a report has a gap, the coordinator cannot tell whether a subagent never searched a subtopic or searched and found nothing, because each subagent returns only its final list of sources. The team wants to keep the goal-based delegation. What should you add?',
    options: [
      "Go back to step-by-step instructions for each subagent, so that the coordinator knows in advance exactly which searches will run.",
      "Have the coordinator search every subtopic again itself whenever a report shows a gap, to confirm whether sources really exist.",
      "Keep the goals, and require each subagent to return what it searched, which sources it rejected and why, alongside the sources it found.",
      "Log every tool call the subagents make to a monitoring dashboard that the team reviews once a week to find gaps in the searches.",
    ],
    correct: [2],
    explanation:
      "Goal-based delegation lets subagents adapt, but the coordinator also needs to see what they did in order to judge gaps. Requiring a short account of searches, rejections and reasons in the result keeps the adaptive behavior and gives the coordinator the visibility to decide whether to re-delegate. Returning to fixed steps gives up the coverage gain, searching again doubles the work, and a weekly dashboard comes too late for the coordinator's decisions within a run.",
    optionExplanations: [
      "Fixed steps restore predictability but lose the coverage that goal-based delegation brought.",
      "Repeating searches in the coordinator duplicates the subagents' work and loads its context.",
      "Goals plus a report of what was searched and rejected combine adaptability with coordinator visibility.",
      "A weekly review helps the team but not the coordinator during the run.",
    ],
    source: examGuideSource(
      "1.3",
      "Designing coordinator prompts that specify research goals and quality criteria rather than step-by-step procedural instructions, to enable subagent adaptability",
    ),
  },
  {
    id: "core-d1-039",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s6",
    question:
      "Your contract pipeline runs three stages per document: translate it into English, extract the clauses, then check the extracted English clauses against the original text. The 3,000 documents arriving each night are processed one after another and take 9 hours, but the nightly window is 4 hours. A colleague proposes running the three stages of each document at the same time in three agents. What should you do?",
    options: [
      "Run the three stages of each document at the same time, as proposed, so that every document finishes in about a third of the time.",
      "Merge the three stages into one prompt per document, so that each document needs a single call instead of three consecutive ones.",
      "Add a coordinator that decides for each document which stages it can skip, so that simple documents pass through more quickly.",
      "Keep the three stages in sequence for each document, and run the pipeline for many documents at the same time.",
    ],
    correct: [3],
    explanation:
      "The stages depend on each other, so they cannot run side by side for the same document; a sequential pipeline is the right structure within each document. The documents, however, are independent, so running many pipelines at once shortens the night without breaking the dependency. Merging the stages removes the separate check against the original, and skipping stages trades reliability for speed.",
    optionExplanations: [
      "Extraction needs the translation and the check needs the extraction, so the stages cannot run at the same time.",
      "One combined prompt gives up the separate check that catches extraction errors.",
      "Skipping stages risks unchecked extractions, which the pipeline exists to prevent.",
      "Sequential stages per document with many documents in parallel respect the dependencies and fit the window.",
    ],
    source: examGuideSource(
      "1.6",
      "Selecting task decomposition patterns appropriate to the workflow: prompt chaining for predictable multi-aspect reviews, dynamic decomposition for open-ended investigation tasks",
    ),
  },
  {
    id: "core-d1-040",
    domain: "D1",
    objectives: ["O37"],
    scenario: "s1",
    question:
      "Your support agent sometimes calls calculate_shipping with the address exactly as the customer typed it, before validate_address has run, and 4% of shipping quotes are based on invalid addresses. Customers often change the delivery address in the middle of a conversation. A teammate proposes forcing validate_address through tool_choice on the first request of each conversation. What is the most reliable fix?",
    options: [
      "Have calculate_shipping accept only the address ID from validate_address, and reject IDs that are missing or no longer match the current address.",
      "Force validate_address on the first request, as proposed, and return to automatic tool choice for the rest of the conversation.",
      "State in calculate_shipping's description that the address must always be checked with validate_address before calling it.",
      "Force validate_address on every request of the conversation, so that the address is checked again before each response.",
    ],
    correct: [0],
    explanation:
      "The quote must always rest on a validated address, including after a change mid-conversation. If calculate_shipping only accepts an ID that validate_address issues, the order is enforced by the tools themselves on every turn. Forcing the check on the first request covers only the start, a description makes the order likely but not certain, and forcing the tool on every request blocks turns that need other tools or a plain answer.",
    optionExplanations: [
      "Requiring the ID from validate_address makes the prerequisite impossible to skip, on every turn.",
      "Forcing the first request misses addresses that change later in the conversation.",
      "A description guides the model but cannot guarantee the order.",
      "Forcing the same tool every turn prevents the agent from doing anything else in those turns.",
    ],
    source: examGuideSource(
      "1.4",
      "Implementing programmatic prerequisites that block downstream tool calls until prerequisite steps have completed (e.g., blocking process_refund until get_customer has returned a verified customer ID)",
    ),
  },
  {
    id: "core-d1-041",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s4",
    question:
      "Yesterday a named Claude Code session analysed 60 files of the order service, and the team wants to build on its findings today. For which two of these overnight changes is a new session that starts from a structured summary of the findings more reliable than resuming the named session and telling it what changed? (Select 2)",
    options: [
      "A merge changed 12 of the 60 files; the merge log names all of them, and the call paths behind the main findings are untouched.",
      "A refactoring renamed and moved most of the modules the session read, so its file paths and excerpts no longer match the code.",
      "Nothing in the code changed; yesterday's discussion ended with a short tangent about logging, and the team simply wants to continue the main thread.",
      "Nearly all 60 files were rewritten from callbacks to async/await; the business logic is the same, but almost every excerpt the session holds is outdated.",
      "Two central files changed, including the signature of charge_card(), which several findings refer to; the other 58 are untouched.",
    ],
    correct: [1, 3],
    explanation:
      "Resuming and naming the changed files works as long as most of the earlier tool results still match the code, even if a few central files changed. When almost everything the session read is outdated, as after a broad move of modules or a rewrite of nearly every file, the old results mislead more than they help, and a new session built on a structured summary of the findings is more reliable. The share of stale results decides, not how important the changed files are.",
    optionExplanations: [
      "Twelve known files out of 60, with the main call paths intact, can be re-checked after resuming.",
      "Most file paths and excerpts are stale, so a fresh start from a summary is more reliable.",
      "An unhelpful tangent is no reason to drop a session whose results are all still valid.",
      "Almost every excerpt is outdated, even though the logic is the same, so the old tool results would mislead.",
      "Two changed files, even central ones, are best handled by resuming and pointing Claude at them.",
    ],
    source: examGuideSource(
      "1.7",
      "Choosing between session resumption (when prior context is mostly valid) and starting fresh with injected summaries (when prior tool results are stale)",
    ),
  },
  {
    id: "core-d1-042",
    domain: "D1",
    objectives: ["O01"],
    scenario: "s1",
    question:
      "Your support agent can request several tool calls in one response, and the loop runs them concurrently. For which two customer messages should Claude send several tool calls together in a single response? (Select 2)",
    options: [
      '"What is the delivery status of orders 4471 and 4502?", with both order numbers given in the message.',
      '"Refund my last order", where the refund amount is only known after lookup_order has returned the order.',
      '"What is the status of order 4471?", where one lookup_order call answers the whole question.',
      '"How many loyalty points do I have, and is the blue kettle in stock?", for a customer whose account ID the agent already has.',
      '"Cancel orders 4471 and 4502", where policy requires the customer to confirm each cancellation after seeing its fee.',
    ],
    correct: [0, 3],
    explanation:
      "Several calls belong in one response when the question needs more than one call and none of them depends on another's result or on an answer from the customer. Two orders with known numbers, or points and stock for an identified customer, meet both conditions. A refund needs the amount from the lookup first, a single-order question needs only one call, and cancellations that require the customer to confirm a fee have to wait for that answer.",
    optionExplanations: [
      "Two independent lookups with known order numbers can go out together.",
      "The refund depends on the amount returned by lookup_order, so the calls must run in sequence.",
      "One call answers the question, so there is nothing to send together.",
      "Points and stock are independent lookups once the account ID is known.",
      "Each cancellation needs the customer's confirmation first, so the calls cannot be sent straight away.",
    ],
    source: examGuideSource(
      "1.4",
      "Decomposing multi-concern customer requests into distinct items, then investigating each in parallel using shared context before synthesizing a unified resolution",
    ),
    docs: [
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote: "Parallel tool use is on by default.",
      },
    ],
  },
  {
    id: "core-d1-043",
    domain: "D1",
    objectives: ["O05"],
    scenario: "s4",
    question:
      'Your documentation agent has a link-checker subagent that must run make linkcheck to find broken links and report them. Its definition lists Read, Grep and Bash, and its prompt says "Only run make linkcheck." In 4 of the last 300 runs, it also ran other commands, twice using sed to "fix" a broken link in a Markdown file. The team requires that this subagent can run nothing but the link check and keeps running it itself, without round trips through the coordinator. What should you do?',
    options: [
      "Remove Bash from the subagent's tools, and let the coordinator run make linkcheck whenever the subagent asks for it.",
      "Strengthen the prompt with examples of forbidden commands such as sed -i and mv, and repeat the rule at the end.",
      "Keep Bash, and add a PreToolUse hook that allows Bash calls from this subagent only when the command is make linkcheck.",
      "Keep Bash, and have the coordinator run git checkout after each run, so that any file the subagent changed is restored.",
    ],
    correct: [2],
    explanation:
      "The subagent needs exactly one shell command, but Bash allows any command, and a prompt cannot guarantee that it is never misused. A hook that checks each Bash call from this subagent and allows only make linkcheck keeps the needed capability and blocks every other command deterministically. Removing Bash also blocks other commands, but moves every link check through the coordinator, and restoring files afterwards lets the unwanted commands run in the first place.",
    optionExplanations: [
      "Without Bash nothing else can run, but every link check becomes a coordinator round trip.",
      "More examples lower the rate but cannot guarantee that only the link check runs.",
      "A hook that allows only make linkcheck keeps the capability and blocks every other command deterministically.",
      "Restoring files afterwards does not stop other commands from running and leaves their other effects.",
    ],
    source: examGuideSource(
      "1.5",
      "Choosing hooks over prompt-based enforcement when business rules require guaranteed compliance",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote: "`agent_id` and `agent_type` are populated when the hook fires inside a subagent.",
      },
    ],
  },
  {
    id: "core-d1-044",
    domain: "D1",
    objectives: ["O01"],
    scenario: "s4",
    question:
      "You are reviewing the agentic loop of your codebase assistant before release. It sends the conversation to Claude, inspects each response, runs any requested tools, and decides whether to continue. Which two behaviors of the loop are correct? (Select 2)",
    options: [
      'When a response contains a text block such as "Let me check the config" and a tool_use block, it runs the tool and continues the loop.',
      "When Claude requests three tools in one response, it sends each result back as a separate user message as soon as that tool finishes.",
      "When Claude requests three tools in one response, it returns all three results together in a single user message, one tool_result block each.",
      'When a response ends with stop_reason "max_tokens", it treats the task as finished and returns the partial text as the answer.',
      "It stops after five iterations in every case, because five tool calls were enough for all tasks in the test suite.",
    ],
    correct: [0, 2],
    explanation:
      "The loop should follow what Claude asks for: as long as a response requests tools, the loop runs them and continues, even when the response also contains explanatory text. Results of tools requested in the same response go back together in one message, one result block per call. Splitting them into separate messages, passing off a truncated response as the answer, or stopping after a fixed number of iterations all cut work short or disturb how Claude reasons about the results. The single-message rule for results comes from the API docs.",
    optionExplanations: [
      "Text alongside a tool request is commentary; the tool request means the task is not finished.",
      "Separate messages per result break the pattern of one response, one set of results.",
      "All results of one response belong together in a single message.",
      "A response cut off at max_tokens is incomplete; returning it as the answer passes on a truncated result.",
      "A fixed iteration count as the stopping rule cuts off tasks that need more steps.",
    ],
    source: examGuideSource(
      "1.1",
      "Avoiding anti-patterns such as parsing natural language signals to determine loop termination, setting arbitrary iteration caps as the primary stopping mechanism, or checking for assistant text content as a completion indicator",
    ),
    docs: [
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote: 'Repeat from step 2 while `stop_reason` is `"tool_use"`.',
      },
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote: "every tool result returns in a single user message",
      },
    ],
  },
  {
    id: "core-d1-045",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s3",
    question:
      "You are writing the responsibilities into your research coordinator's system prompt. The system has search, analysis and synthesis subagents. Run logs show that one-line factual questions average four minutes, about the same as broad research topics, and reviewers find obvious gaps in some final reports. Which two responsibilities should the coordinator take on? (Select 2)",
    options: [
      "Let the analysis subagent call the search subagent directly whenever it needs more sources, so that the coordinator is not slowed down.",
      "Decide for each query which subagents are actually needed, instead of always running search, analysis and synthesis in full.",
      "Pass every subagent the coordinator's full conversation history, so that no subagent ever lacks context about the client.",
      "Skip the analysis subagent whenever search returns fewer than ten sources, so that small queries finish faster.",
      "Check the synthesis output for gaps and send targeted follow-up tasks to search and analysis before the report is finalized.",
    ],
    correct: [1, 4],
    explanation:
      "The coordinator owns the shape of each run: it decides which subagents a query really needs, and it reviews the synthesis for gaps and re-delegates targeted work until coverage is sufficient. Those two responsibilities address both symptoms. Direct calls between subagents bypass the coordinator's control, passing full histories floods subagents with unrelated context, and a fixed rule based on source counts replaces the coordinator's judgment about what each query needs.",
    optionExplanations: [
      "Direct subagent-to-subagent calls bypass the coordinator's visibility and error handling.",
      "Selecting subagents per query keeps simple questions fast.",
      "Subagents need the relevant context in their task, not the whole history.",
      "A fixed source-count rule ignores what the query needs; a broad topic with few sources may still need analysis.",
      "Reviewing the synthesis for gaps and re-delegating closes the gaps before the report goes out.",
    ],
    source: examGuideSource(
      "1.2",
      "Designing coordinator agents that analyze query requirements and dynamically select which subagents to invoke rather than always routing through the full pipeline",
    ),
  },
  {
    id: "core-d1-046",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      "Your support agent's business rules are being moved from the system prompt into Agent SDK hooks. Some rules must act before a tool runs, others on what a tool returns. Which two rules belong in a hook that runs before the tool call, rather than in one that runs after it? (Select 2)",
    options: [
      "Block apply_discount for discounts above 30% and route the case to a supervisor instead.",
      "Convert amounts that the payments tool reports in cents into decimal amounts with a currency code.",
      "Mask card numbers in get_customer results so that the model never receives them.",
      "Deny delete_account for accounts that still have open invoices, with a reason the agent can explain.",
      "Write every completed refund, with its amount and order ID, to the finance audit log.",
    ],
    correct: [0, 3],
    explanation:
      "A rule that must stop an action has to run before the action happens, so blocking large discounts and denying account deletion belong in a pre-call hook. Rules that work on what a tool returns, such as converting amounts or masking card numbers in results, belong after the call, and logging completed refunds needs the call to have finished. Placing a blocking rule after the call would only detect the violation once the discount was granted or the account deleted.",
    optionExplanations: [
      "Stopping a large discount must happen before apply_discount executes.",
      "The amounts exist only in the result, so conversion happens after the call.",
      "Masking acts on returned data, so it belongs after the call.",
      "Denying the deletion must happen before delete_account runs.",
      "Logging a completed refund needs the call to have finished.",
    ],
    source: examGuideSource(
      "1.5",
      "Hook patterns that intercept outgoing tool calls to enforce compliance rules (e.g., blocking refunds above a threshold)",
    ),
  },
  {
    id: "core-d1-047",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s4",
    question:
      "Your team uses Claude Code sessions for long codebase investigations. A colleague asks when forking an existing session is the right tool rather than resuming it, starting fresh, or using subagents. For which two situations is forking the session the best choice? (Select 2)",
    options: [
      "Continuing yesterday's investigation of the auth module, whose code has not changed since then.",
      "Researching four independent subtopics at the same time, each needing its own searches.",
      "Comparing a queue-based and a polling design for the notification service, both building on the same two-hour analysis.",
      "Trying a risky schema redesign from the current analysis while keeping that analysis available for a safer alternative.",
      "Building on last week's analysis after a refactoring has moved most of the files it read.",
    ],
    correct: [2, 3],
    explanation:
      "Forking creates independent branches from a shared baseline, so it fits when one analysis should feed two divergent explorations without them influencing each other. Comparing two notification designs and trying a risky design while keeping the baseline intact are exactly that. Unchanged work is simply resumed, independent subtopics are a job for parallel subagents, and an analysis built on files that have since moved should be replaced by a fresh session with a summary.",
    optionExplanations: [
      "Unchanged code and one line of work call for resuming the named session.",
      "Independent subtopics without a shared analysis fit parallel subagents.",
      "Two designs explored from one shared analysis is the case forking is made for.",
      "Forking keeps the baseline untouched while one branch tries the risky path.",
      "Stale results after a large refactoring call for a fresh start with a summary.",
    ],
    source: examGuideSource(
      "1.7",
      "Using fork_session to create parallel exploration branches (e.g., comparing two testing strategies or refactoring approaches from a shared codebase analysis)",
    ),
  },
  {
    id: "core-d1-048",
    domain: "D1",
    scenario: "s5",
    question:
      "Since a refactoring of its loop, your CI agent that fixes failing tests behaves differently. Traces show Claude rerunning test suites it already ran and re-reading files from two turns earlier; jobs average 31 tool calls instead of 12, and token cost per job has risen. Every request of a job is now about the same size, however long the job has run. Later fixes often depend on the exact failure output of earlier test runs. What should you change in the loop?",
    options: [
      "Add an instruction to the system prompt that Claude must never repeat a tool call it has already made during the current job.",
      "Have the loop keep a short summary of all earlier tool results in each request, so that requests stay small but earlier steps remain visible.",
      "Send the full conversation with each request: the earlier messages, each of Claude's responses with its tool calls, and the new tool results.",
      "Cache test runs and file reads in the loop, and return the cached output whenever Claude requests a call it has already made in this job.",
    ],
    correct: [2],
    explanation:
      "Claude decides its next step from the conversation it is sent, so tool results have to stay in the history between iterations. Requests that no longer grow during a job show that earlier results are being dropped: Claude no longer knows which tests it ran or what the files said, and repeats the calls, which is why cost rose. A summary would keep requests small but lose the exact failure output that later fixes depend on.",
    optionExplanations: [
      "Claude cannot avoid calls it does not know it made: the earlier calls are no longer in the conversation it receives.",
      "A summary keeps the outline of earlier steps but drops the exact failure output that the stem says later fixes need.",
      "Each request carries the earlier messages, Claude's responses and the new results, so Claude can build on everything it has already found.",
      "The repeated calls get cheaper, but Claude still loses what it learned and spends turns asking again for information it already had.",
    ],
    source: examGuideSource(
      "1.1",
      "Adding tool results to conversation context between iterations so the model can incorporate new information into its reasoning",
    ),
    docs: [
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote:
          "Send a new request containing the original messages, the assistant's response, and a user message with the tool_result blocks.",
      },
    ],
  },
  {
    id: "core-d1-049",
    domain: "D1",
    scenario: "s1",
    question:
      "After a loop refactoring, every request your support agent sends after a lookup_order call is rejected with a 400 invalid_request_error. The loop now returns the lookup_order output as plain text in the next user message. What fixes this?",
    options: [
      "Return the output as a tool_result block that carries the id of Claude's tool_use block.",
      "Put the lookup_order output into the next request's system prompt instead.",
      "Add a short assistant acknowledgement first, then send the tool_result in the next user message.",
      "Return the output as a tool_result block with a newly generated id for the result.",
    ],
    correct: [0],
    explanation:
      "Claude reasons about its next step from tool results that sit in the conversation history right after its tool call. The API expects the next user message to hold one tool_result block per tool_use block, linked by the tool_use block's id. Plain text breaks that link, so the request is rejected. A message in between, or a result with an id that matches no call, breaks the same rule in another way.",
    optionExplanations: [
      "A tool_result that names the tool_use id, directly after the call, is the shape the API requires.",
      "The tool_use block would still have no result after it, and output in the system prompt is not tied to the call that produced it.",
      "Tool results must immediately follow the tool use message; nothing may be placed in between.",
      "The result must name the id of the tool_use block it answers, otherwise Claude's call stays unanswered.",
    ],
    source: examGuideSource(
      "1.1",
      "How tool results are appended to conversation history so the model can reason about the next action",
    ),
    docs: [
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          "Tool result blocks must immediately follow their corresponding tool use blocks in the message history.",
      },
      {
        label: "Claude API docs: Parallel tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use.md",
        quote: "Match each result to its call with tool_use_id",
      },
    ],
  },
  {
    id: "core-d1-050",
    domain: "D1",
    scenario: "s1",
    question:
      "You are redesigning your support agent, which follows a hand-built decision tree: messages with refund keywords trigger get_customer, lookup_order and process_refund in that order, and anything that fits no branch goes to escalate_to_human. Logs show that 31% of tickets reach that fallback, many of them mixed requests the tools could resolve. The new loop must also know reliably when to hand a reply back to the customer. Which two design choices fit? (Select 2)",
    options: [
      "Keep the decision tree, and add branches for the mixed requests that appear most often in the fallback logs, so that fewer tickets reach escalation.",
      "Let Claude read each tool result and decide whether another tool is needed and which one, using the tool descriptions to tell them apart.",
      "Cap every ticket at six tool calls and send the reply at that point, since the longest ticket in last month's logs needed six calls.",
      'Send the reply once Claude\'s text contains a closing phrase such as "Is there anything else I can help with?", so that tickets close promptly.',
      "Keep running the tools Claude requests and calling it again, and send the reply only once Claude ends its turn without a tool request.",
    ],
    correct: [1, 4],
    explanation:
      "A decision tree only handles the requests its authors foresaw, so mixed requests fall through to escalation. Letting Claude pick each next tool from what it has learned handles combinations no branch covers. The loop then needs a reliable end: it keeps executing tools while Claude asks for them and stops when Claude ends its turn. A closing phrase looks like a completion signal but is text parsing, and a fixed cap cuts off longer tickets.",
    optionExplanations: [
      "More branches still cover only foreseen combinations, and each new kind of request needs another one.",
      "Model-driven tool choice adapts to each request, so mixed requests no longer need a branch of their own.",
      "An arbitrary cap as the main stopping rule cuts off tickets that need more calls and adds nothing for shorter ones.",
      "Parsing a phrase guesses at completion and fails whenever Claude words its reply differently.",
      "The end of Claude's turn is the explicit signal that it needs no more tools, so it is the reliable point to reply.",
    ],
    source: examGuideSource(
      "1.1",
      "The distinction between model-driven decision-making (Claude reasons about which tool to call next based on context) and pre-configured decision trees or tool sequences",
    ),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote: "Each set of tool results feeds back to Claude for the next decision.",
      },
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote:
          'In practice this reads as: while stop_reason == "tool_use", run the tools and continue the conversation.',
      },
    ],
  },
  {
    id: "core-d1-051",
    domain: "D1",
    scenario: "s3",
    question:
      'Your web search subagent uses the server-side web search tool, and its loop treats every response whose stop_reason is not "tool_use" as the final answer. In 9% of runs on broad topics, the subagent hands the coordinator search results without the written summary it was asked for. In all of these runs, the last response has stop_reason "pause_turn". What should the loop do with such a response?',
    options: [
      "Send the conversation back to Claude including the paused response, so that it continues the search where it stopped and then finishes its turn.",
      "Treat the response as a failed run and start the subagent again from the original task, with an added note to search more efficiently.",
      "Raise max_tokens for the subagent, so that its responses have enough room to finish the summary before the output is cut off.",
      "Pass the search results to the coordinator as they are, so that the synthesis subagent writes the missing summary from them instead.",
    ],
    correct: [0],
    explanation:
      'The loop should end only when Claude has finished its turn, not on any stop_reason other than "tool_use". "pause_turn" means the server-side search loop reached its iteration limit and the work is not complete; re-sending the conversation with the paused response lets Claude continue where it left off. Restarting throws away the searches already done. Note: the guide names only "tool_use" and "end_turn"; the current docs describe "pause_turn" for server tools.',
    optionExplanations: [
      "A paused turn is unfinished work, and re-sending it with the paused response lets Claude continue instead of starting over.",
      "A restart repeats every search already run, and the next run can pause at the same point again.",
      'The response was paused by the server-side loop, not cut off by the output limit, which would show "max_tokens".',
      "The search subagent's task is left unfinished, and synthesis gets raw results without the summary it expects.",
    ],
    source: examGuideSource("1.1", 'inspecting stop_reason ("tool_use" vs "end_turn")'),
    docs: [
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote:
          "A paused turn means the work isn't complete; re-send the conversation (including the paused response) to let the model continue where it left off.",
      },
    ],
  },
  {
    id: "core-d1-052",
    domain: "D1",
    scenario: "s4",
    question:
      'Your codebase agent sometimes ends its turn with a question for the engineer, such as "Should the migration also cover archived tenants?". A teammate added a rule: when a response with stop_reason "end_turn" does not contain the word DONE, the loop sends "Please continue" and calls Claude again. Since then, 18% of runs generate migrations for archived tenants that nobody approved, and some runs cycle until the budget limit stops them. How should the loop handle these responses?',
    options: [
      "Tell Claude in the system prompt never to ask the engineer questions and to write DONE at the end of every finished task.",
      "Treat end_turn as the end of the agent's turn and pass the reply to the engineer, whose answer then starts the next turn.",
      "Have a second model classify each final reply as a question or an answer, and return only the questions to the engineer.",
      'Keep the rule, but send at most three "Please continue" messages per run, so that runs no longer cycle until the budget stops them.',
    ],
    correct: [1],
    explanation:
      'stop_reason "end_turn" means Claude has finished its turn, whether with a result or with a question it cannot answer alone. Deciding from the text, here the missing word DONE, is the natural-language anti-pattern: it overrides a clear signal and pushes Claude to guess on a decision the engineer should make. Handing the reply back respects the turn boundary. A classifier or a limit on the rule only works around a rule that should not exist.',
    optionExplanations: [
      "Forbidding questions forces Claude to guess on decisions that belong to the engineer, and DONE is still a text signal.",
      "end_turn is the signal to stop, and a question in the reply is a normal reason to hand control back.",
      "A second model guesses from the text what stop_reason already states, at extra cost for every run.",
      "Fewer pushes stop the cycling, but Claude is still pushed to decide the archived tenants question on its own.",
    ],
    source: examGuideSource(
      "1.1",
      "Avoiding anti-patterns such as parsing natural language signals to determine loop termination",
    ),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote: "Common values are end_turn (model finished normally)",
      },
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote:
          "Turns continue until Claude produces output with no tool calls, at which point the loop ends and the final result is delivered.",
      },
    ],
  },
  {
    id: "core-d1-053",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s3",
    question:
      'Your research coordinator already runs a refinement loop: after synthesis it sends the original research question through search, analysis and synthesis again, always for three rounds. In the traces for "urban heat and public health", rounds two and three return 68% of the sources from round one, the section on heat-related hospital admissions stays thin, and each report costs three times as much as a single pass. Which two changes should you make to the loop? (Select 2)',
    options: [
      "Have the coordinator name each gap it finds in the draft, such as missing admissions data, and delegate new work aimed only at those gaps.",
      "Keep sending the original question, but raise the search subagent's result limit in each later round, so that new sources reach the analysis.",
      "Send targeted queries for the gaps, but always run all three rounds, so that every report receives the same depth of research.",
      "Stop as soon as the coordinator finds no part of the question still thinly supported, with a round limit kept only as a safeguard.",
      "Add a public health statistics subagent to the pipeline and run it in every round for every research topic the system receives.",
    ],
    correct: [0, 3],
    explanation:
      "A refinement loop pays off when the coordinator evaluates the synthesis for gaps, re-delegates with targeted queries and re-runs synthesis until coverage is sufficient. Repeating the original question finds the same sources, which explains the 68% overlap and the tripled cost without better coverage. Targeted queries address the thin section, and a coverage check ends the loop when nothing is missing instead of after a fixed count. A higher result limit is still untargeted.",
    optionExplanations: [
      "Naming the gap turns each extra round into a search for what is actually missing.",
      "More results for the same query mostly add more of the same sources; the admissions gap is never searched for directly.",
      "Targeting fixes the overlap, but a fixed three rounds keeps the tripled cost even when the gaps are closed after one.",
      "A coverage check stops the loop when the report is complete, so easy topics end early and hard ones get the rounds they need.",
      "A specialist helps this one topic but adds cost to every other topic and does not make the loop look for gaps.",
    ],
    source: examGuideSource(
      "1.2",
      "re-delegates to search and analysis subagents with targeted queries, and re-invokes synthesis until coverage is sufficient",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote: "Define what constitutes a successful answer to your research question.",
      },
    ],
  },
  {
    id: "core-d1-054",
    domain: "D1",
    objectives: ["O04"],
    scenario: "s5",
    question:
      "Your CI review uses a coordinator with three subagents for security, performance and test coverage. To save a step, each subagent was given a tool to post its comments on the pull request directly. Developers now see up to 40 comments per PR, the same null-check issue raised twice with different advice, and when the performance subagent fails, its part of the review is simply missing without any notice. Which change fixes this most effectively?",
    options: [
      "Add a script that removes comments on the same lines before they are posted, so that developers no longer see repeated issues in one PR.",
      "Give the subagents a shared list of comments already posted, so that each one can skip issues another subagent has raised before it.",
      "Have the subagents return their results to the coordinator, which merges them into a single review and posts it on the pull request.",
      "Keep the direct posting, and tell each subagent in its system prompt to stay strictly inside its own area, so that overlaps become rare.",
    ],
    correct: [2],
    explanation:
      "In a hub-and-spoke design the coordinator handles communication, error handling and the routing of information, which includes combining results. Once each subagent posts on its own, nobody sees all findings together: duplicates and contradictions reach the developer, and a failed subagent leaves a silent gap. Returning findings and failures to the coordinator lets it merge, reconcile and report a failure explicitly. Unlike direct calls between subagents, the problem here is output that bypasses the coordinator on its way out; a dedup script handles only repeats on the same lines.",
    optionExplanations: [
      "Deduplication by line catches repeats, but not contradictory advice or the missing performance review.",
      "A shared list depends on which subagent posts first and still lets a failure go unnoticed.",
      "The coordinator sees every result, notices a missing one, and can reconcile conflicting advice before anything is posted.",
      "Clearer roles reduce overlap, but conflicts and silent failures remain because no one combines the results.",
    ],
    source: examGuideSource(
      "1.2",
      "Hub-and-spoke architecture where a coordinator agent manages all inter-subagent communication, error handling, and information routing",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote: "only its final message returns to the parent.",
      },
    ],
  },
  {
    id: "core-d1-055",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s4",
    question:
      'Engineers ask your exploration coordinator questions like "Where is the invoice PDF generated?", which it answers well. For "Map everywhere customer email addresses are stored or sent", the trace shows the same three task prompts that the coordinator creates for every request: data models, API handlers and background jobs. The privacy team later finds a message queue, an analytics export and two third-party webhooks that the report never mentions. Most requests are narrow, and their cost must not rise. What should you change?',
    options: [
      "Split every request into eight subagent tasks that together cover all areas of the platform, so that broad requests can no longer miss an area.",
      "Add a refinement round in which the coordinator asks each of the three subagents to search its own area again in more depth.",
      "Let each subagent follow references it finds into other parts of the system, so that areas beyond its own task are reached as well.",
      "Have the coordinator first work out which parts of the system a request touches, then create one subagent task for each part it finds.",
    ],
    correct: [3],
    explanation:
      "The coordinator gave a broad request the same three tasks as any other, so the queue, the export and the webhooks were never assigned to anyone. Deriving the subtasks from what the request touches gives broad requests more tasks and keeps narrow ones small, which meets the cost constraint. Eight fixed tasks would cover everything but raise the cost of every narrow request. Subagents that roam beyond their task overlap and leave coverage to chance.",
    optionExplanations: [
      "Coverage improves, but every narrow request now pays for eight subagents, which breaks the cost constraint.",
      "Searching the same three areas again cannot find a queue or webhooks that lie outside them.",
      "Roaming subagents duplicate each other's work and may or may not reach the missing systems; coverage is still not planned.",
      "The number and scope of subtasks follow the request, so broad requests are covered and narrow ones stay cheap.",
    ],
    source: examGuideSource(
      "1.2",
      "Risks of overly narrow task decomposition by the coordinator, leading to incomplete coverage of broad research topics",
    ),
  },
  {
    id: "core-d1-056",
    domain: "D1",
    objectives: [],
    scenario: "s3",
    question:
      "To cut latency, you gave your research coordinator the same web search and document tools its subagents use. Its system prompt still says to delegate all research. Traces now show the coordinator running about half of the searches itself. On broad topics its conversation grows past 140,000 tokens, it loses track of which subtopics are already covered, and two subagents are sometimes sent the same subtopic. Report quality matters more than the latency gain. What is the most effective change?",
    options: [
      "Let the coordinator's conversation be summarized automatically once it passes 100,000 tokens, so that it keeps enough room to track the covered subtopics.",
      "Keep the tools, and add a shared progress file in which the coordinator and every subagent record each subtopic they have already searched.",
      "Take the research tools away from the coordinator, so that it only splits the work, hands it out and combines the results it gets back.",
      "Move the coordinator to a model with a larger context window, so that the search results of broad topics fit in without pushing out its plan.",
    ],
    correct: [2],
    explanation:
      "A coordinator's job is to break the topic down, delegate and combine the results. Each subagent works in its own context and returns only its final message, so raw search results never reach the coordinator. With the research tools, the coordinator does the work itself, its context fills with that raw material, and it loses the overview it needs to assign subtopics. A progress file tracks subtopics but leaves the coordinator's context full of raw results.",
    optionExplanations: [
      "Summarizing older history can drop exactly the details of what is covered, and the raw search results keep arriving in the coordinator's context.",
      "The file helps with tracking, but the coordinator still fills its own context with raw search results and keeps doing the subagents' work.",
      "Without research tools the coordinator can only delegate, and the subagents' isolated contexts keep the raw material out of its conversation.",
      "A larger window postpones the limit, but accuracy and recall drop as the context grows, so a crowded coordinator still loses track.",
    ],
    source: examGuideSource(
      "1.2",
      "The role of the coordinator in task decomposition, delegation, result aggregation",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "intermediate tool calls and results stay inside the subagent; only its final message returns to the parent.",
      },
      {
        label: "Claude API docs: Context windows",
        url: "https://platform.claude.com/docs/en/build-with-claude/context-windows.md",
        quote:
          "As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*.",
      },
    ],
  },
  {
    id: "core-d1-057",
    domain: "D1",
    objectives: ["O04"],
    scenario: "s1",
    question:
      "You are splitting your support agent into a coordinator and three subagents: account, orders and refund policy. Compliance requires one place that shows why each refund was granted or denied, and that each subagent receives only the customer data its task needs. Policy checks should add little latency, but the compliance rules take priority. Which two design choices meet these requirements? (Select 2)",
    options: [
      "Let the orders subagent ask the policy subagent directly whenever it needs a rule, so that policy checks skip the round trip through the coordinator.",
      "Pass every subagent the full customer conversation and account record, so that none of them ever has to ask for missing context.",
      "Route every request and result through the coordinator, which decides the next step and records why each refund was granted or denied.",
      "Run all three subagents on every ticket, so that the coordinator always has complete information before it decides on a refund.",
      "Have the coordinator put only the facts each task needs into that subagent's prompt, for example the order ID for the orders subagent.",
    ],
    correct: [2, 4],
    explanation:
      "Routing all subagent communication through the coordinator gives one place where every decision and its reasons are visible, which is the compliance requirement. Because subagents start with an isolated context, the coordinator also controls what each one sees: it can pass only the facts a task needs. Direct calls between subagents save a round trip but take those exchanges out of the coordinator's record. Full transcripts for every subagent break the data rule.",
    optionExplanations: [
      "It saves latency, but the policy decision then happens outside the coordinator, so the refund reasons are no longer in one place.",
      "Every subagent would see data its task does not need, which breaks the second compliance requirement.",
      "With all traffic through the coordinator, it can record each decision and its reasons in one place.",
      "Running every subagent on every ticket adds latency and cost, and sends customer data to subagents that do not need it.",
      "Subagents receive only what their prompt contains, so the coordinator can keep each one to the data its task needs.",
    ],
    source: examGuideSource(
      "1.2",
      "Routing all subagent communication through the coordinator for observability, consistent error handling, and controlled information flow",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "The only content you pass from parent to subagent is the Agent tool's prompt string",
      },
    ],
  },
  {
    id: "core-d1-058",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s3",
    question:
      'For "microplastics in drinking water", the coordinator gives three search subagents distinct subtopics: health effects, sources of contamination and filtration. The subtopics do not overlap, yet 14 of the 36 sources returned appear in two or three results; most of them are broad review articles that cover all three subtopics. Search cost per report must drop, and the three searches must keep running in parallel. What is the most effective change?',
    options: [
      "Keep the subtopics, and give each subagent the list of sources the others have already found, so that it can skip those sources.",
      "Give each subagent one kind of publication instead, such as reviews, primary studies or government reports, each covering all three subtopics.",
      "Remove the duplicate sources after the three searches have finished and before the analysis subagent receives the combined results.",
      "Narrow each subtopic further, for example to health effects in children, so that the three subtopics overlap even less than today.",
    ],
    correct: [1],
    explanation:
      "Partitioning only prevents duplication if the partition matches how the sources are organized. Here the subtopics are distinct, but review articles span all three, so every subagent finds them. Giving each subagent one kind of publication gives each review article exactly one owner, which cuts search cost while the three searches still run in parallel. Sharing lists between running subagents would make them wait on each other, and deduplication after the search saves analysis work but not search cost.",
    optionExplanations: [
      "Each subagent would need the others' results first, so the searches could no longer run in parallel.",
      "Each kind of publication has one owner, so the review articles are found once and no search covers them twice.",
      "Analysis no longer processes duplicates, but the searches still find them, so search cost does not drop.",
      "The duplication comes from sources that span subtopics, not from overlapping subtopics, and narrower subtopics lose coverage.",
    ],
    source: examGuideSource(
      "1.2",
      "Partitioning research scope across subagents to minimize duplication (e.g., assigning distinct subtopics or source types to each agent)",
    ),
  },
  {
    id: "core-d1-059",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s2",
    question:
      "Your team asks Claude Code to move a 400-file Python backend from an in-house database wrapper to SQLAlchemy 2. Nobody knows exactly which modules use the wrapper directly, two services are known to patch it at runtime, and every merged step must keep the build green. Which two approaches should shape how the work is broken down? (Select 2)",
    options: [
      "Have Claude convert the whole backend in one session and open a single pull request once the full test suite passes on the result.",
      "Before editing, have Claude find every module that calls the wrapper or relies on those callers, and where the two services patch it at runtime.",
      "Sequence the work as small steps that each keep the build green, and reorder the remaining steps whenever one reveals a dependency nobody had listed.",
      "Have plan mode produce a complete file-by-file plan for all 400 files upfront, then carry out that plan exactly as written to avoid drift.",
      "Split the 400 files across ten parallel subagents with the same instructions, so that the migration finishes in about a tenth of the time.",
    ],
    correct: [1, 2],
    explanation:
      "An open-ended change with unknown dependencies starts with mapping the structure, then a prioritized plan that adapts as dependencies turn up. Finding the callers and the runtime patches shows where the work and the risks are, and small steps keep each merge buildable. A complete upfront plan is a good start, but carrying it out unchanged ignores the dependencies nobody knows yet. One large pull request breaks the green-step requirement.",
    optionExplanations: [
      "One pull request for the whole backend is not a series of green merged steps, and a failure is hard to locate in it.",
      "Knowing the callers and the runtime patches first shows where the real work and the risks are before anything is changed.",
      "Small green steps meet the build requirement, and reordering handles dependencies that only appear during the work.",
      "Planning first is sensible, but a plan that cannot change will break on the dependencies nobody knows about yet.",
      "Agents with the same instructions edit shared modules independently, in no order and without a shared picture of the dependencies.",
    ],
    source: examGuideSource(
      "1.6",
      "by first mapping structure, identifying high-impact areas, then creating a prioritized plan that adapts as dependencies are discovered",
    ),
  },
  {
    id: "core-d1-060",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s5",
    question:
      "Your CI platform runs five Claude jobs. Which two of them should use dynamic, adaptive decomposition rather than a fixed prompt chain? (Select 2)",
    options: [
      "Checking each pull request against the team's five review criteria.",
      "Finding out why the nightly integration tests turned flaky last week.",
      "Generating release notes from merged pull requests in a fixed format.",
      "Reviewing a large 30-file pull request against the security checklist.",
      "Tracing which recent change made the build three times slower.",
    ],
    correct: [1, 4],
    explanation:
      "A fixed chain fits work whose steps are known in advance, such as checking set criteria, producing a fixed format, or reviewing many files against one checklist. Investigations like flaky tests or a slower build are open-ended: the next step depends on what the last one found, so subtasks have to be generated as findings come in. A large pull request is still predictable, since size alone does not make a task open-ended.",
    optionExplanations: [
      "Five known criteria are a predictable multi-aspect review, which suits a fixed chain.",
      "The cause is unknown, so each finding decides what to look at next.",
      "A fixed output format from known inputs is a predictable sequence.",
      "Thirty files make the review bigger, not open-ended: the checklist steps are known in advance.",
      "Finding the change behind the slowdown means following leads as they appear.",
    ],
    source: examGuideSource("1.6", "dynamic decomposition for open-ended investigation tasks"),
  },
  {
    id: "core-d1-061",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s5",
    question:
      "Your CI review is a three-step chain: one pass per changed file, a cross-file pass, then a step that writes the PR comments in the team's format. Reviews of large pull requests take nine minutes, and a teammate proposes an autonomous agent that plans its own steps for each pull request. When a false-positive comment appears, the team must see which step produced it, and every pull request must get the same review structure. What should you do?",
    options: [
      "Replace the chain with the autonomous agent and have it log its plan for each pull request, so that every false positive can be traced back.",
      "Keep the chain and store each step's output next to the comments it leads to, so that a false positive can be followed back to its step.",
      "Merge the three steps into one prompt with a headed section per step, so that each pull request needs only one call instead of several.",
      "Keep the chain for small pull requests and use the autonomous agent above 15 changed files, so that large reviews get faster.",
    ],
    correct: [1],
    explanation:
      "Prompt chaining suits reviews whose steps are known in advance, and each step's output is a separate result that can be logged and inspected. Both requirements point there: the same structure for every pull request, and tracing a false positive to the step that produced it. An agent that plans per pull request produces a different structure each time, and a logged plan does not change that; using it only for large pull requests breaks the same rule. A single prompt loses the intermediate outputs.",
    optionExplanations: [
      "A logged plan helps tracing, but the agent still chooses different steps per pull request, which breaks the fixed structure.",
      "The steps stay the same for every pull request, and separate outputs show where a false positive came from.",
      "One combined call removes the intermediate outputs, so a false positive can no longer be traced to a step.",
      "Large reviews might get faster, but they would no longer share the structure that every pull request must have.",
    ],
    source: examGuideSource(
      "1.6",
      "Prompt chaining patterns that break reviews into sequential steps (e.g., analyze each file individually, then run a cross-file integration pass)",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote: "Each step is a separate API call so you can log, evaluate, or branch at any point.",
      },
    ],
  },
  {
    id: "core-d1-062",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s2",
    question:
      "Your team must move 1,800 React components from a deprecated date library to a new one. The target API is the same everywhere; only the surrounding call syntax varies, so a codemod cannot handle it. A colleague wants Claude Code to investigate the codebase and plan subtasks adaptively as it goes. Each file's change must be reviewable on its own. How should the work be decomposed?",
    options: [
      "Let one long session investigate the codebase, create subtasks as it discovers patterns, and migrate the files in the order it judges best.",
      "Ask Claude to migrate all 1,800 files in one session, run the test suite afterwards, and review the combined diff at the end.",
      "Split the files across twelve parallel sessions, each given a directory and the instruction to work out the migration approach on its own.",
      "List the files, try one fixed per-file prompt on a few of them, fix the prompt, then run it over all the remaining files.",
    ],
    correct: [3],
    explanation:
      "When every unit gets the same, known change, a fixed per-file pipeline fits better than adaptive decomposition: there is nothing to discover that would change the plan, since only the local syntax differs. One prompt per file keeps each change separate and reviewable, and trying it on a few files first catches problems before the large run. Adaptive planning suits open-ended work and here only adds a long session. Twelve sessions that work out their own approach produce inconsistent changes.",
    optionExplanations: [
      "Adaptive planning fits open-ended tasks; for one known change it adds a long session without changing the plan.",
      "One combined diff over 1,800 files breaks the requirement that each file's change can be reviewed on its own.",
      "Each session would work out its own approach, so the same change would be made in different ways.",
      "A fixed per-file prompt, tested on a few files first, makes the same reviewable change in every file.",
    ],
    source: examGuideSource(
      "1.6",
      "When to use fixed sequential pipelines (prompt chaining) versus dynamic adaptive decomposition based on intermediate findings",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "Try it on three files first, see what goes wrong, fix the prompt, then run the rest.",
      },
    ],
  },
  {
    id: "core-d1-063",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      "Your support agent escalates mid-process when a case needs a supervisor, and supervisors see only the handoff note, never the conversation. Last month, 6% of escalated refund cases ended with the customer refunded twice, and in 40% of cases supervisors spent their first minutes working out how much was still owed and what to do next. Supervisors aim to close a case within three minutes. Which two additions to the handoff note address these problems? (Select 2)",
    options: [
      "The actions already completed, with amounts and transaction IDs, for example a partial refund of $40 on order 7731.",
      "The full conversation transcript pasted below the note, so that the supervisor has every detail of the exchange at hand.",
      "A prefilled refund form for the full order amount, so that the supervisor can pay the customer with a single click.",
      "The recommended next step with the amount still owed, for example a refund of the remaining $35 on order 7731.",
      "A request that the customer repeat their account details to the supervisor, so that identity is confirmed once more.",
    ],
    correct: [0, 3],
    explanation:
      "A human who cannot see the transcript needs a structured summary that stands on its own. The duplicate refunds show that the note lacks what has already been done, with amounts and IDs; the lost minutes show that it lacks the recommended next step with the amount still open. A pasted transcript contains both, but the supervisor has to dig them out, which breaks the three-minute target and is exactly what a compiled summary avoids.",
    optionExplanations: [
      "Completed actions with amounts and IDs tell the supervisor that part of the refund has already been paid, which prevents the second refund.",
      "The facts are in there somewhere, but the supervisor has to read the whole exchange to find them, which does not fit a three-minute case.",
      "A form for the full amount invites exactly the second payment that the double refunds show, since part may already be paid.",
      "The recommended action with the open amount tells the supervisor what to do without reconstructing the case.",
      "Repeating identity checks moves work to the customer and fixes neither the double refunds nor the missing next step.",
    ],
    source: examGuideSource(
      "1.4",
      "Compiling structured handoff summaries (customer ID, root cause, refund amount, recommended action) when escalating to human agents who lack access to the conversation transcript",
    ),
  },
  {
    id: "core-d1-064",
    domain: "D1",
    objectives: [],
    scenario: "s6",
    question:
      "Your extraction pipeline sends contract text to a certified external translation service, then extracts clauses. Two ordering rules live in the prompt: call redact_personal_data before every translate_text call, which compliance requires without exception, and extract the header before the line items, which usually helps but cannot be met by the 15% of contracts that are amendments with no header at all. Audits found 3 of 4,000 translations sent with unredacted names. A teammate wants code gates for both rules. What should you do?",
    options: [
      "Gate both rules in code, so that translate_text waits for redaction and line-item extraction waits until a header has been extracted.",
      "Keep both rules in the prompt and add examples of redaction before translation, so that the three failures in 4,000 disappear.",
      "Scan each translation for personal names after the call and alert compliance on a hit, and keep the header rule in the prompt.",
      "Block translate_text in code until redaction has run on that text, and keep the header rule as guidance in the prompt.",
    ],
    correct: [3],
    explanation:
      "Code gates belong where compliance must be deterministic: prompt instructions have a non-zero failure rate, and three unredacted translations are already a breach. The header rule is different, since it is a preference that 15% of contracts cannot meet; a hard gate would block every amendment without a header. Enforce the redaction rule in code and leave the header rule as guidance the model can skip when a contract has no header.",
    optionExplanations: [
      "The redaction gate is right, but a hard header gate would block the 15% of contracts that have no header at all.",
      "More examples lower the failure rate but cannot bring it to zero, which the compliance rule requires.",
      "Checking after the call is too late: the unredacted text has already reached the external service.",
      "The gate guarantees redaction before any text leaves, while the header rule stays flexible for contracts without a header.",
    ],
    source: examGuideSource(
      "1.4",
      "When deterministic compliance is required (e.g., identity verification before financial operations), prompt instructions alone have a non-zero failure rate",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote: "Block dangerous operations before they execute",
      },
    ],
  },
  {
    id: "core-d1-065",
    domain: "D1",
    objectives: [],
    scenario: "s6",
    question:
      'Your extraction agent must get "valid" from validate_record before write_record sends a record to the ERP, which consumes new records within seconds. A code check blocks write_record unless validate_record was called earlier for the same document. Still, 0.6% of ERP records fail the schema. In those traces, validation returned two errors, the agent corrected the JSON itself, and then wrote it. Most errors are simple fixes the team wants corrected automatically, and the ERP vendor\'s write API cannot be changed. What should you do?',
    options: [
      "Allow write_record only for the exact payload that validate_record has passed, so that any later correction must be validated again.",
      "Tell the agent in the prompt to call validate_record again after every correction and before it calls write_record.",
      "Check every record after write_record has succeeded, and ask the ERP team to delete the records that fail the schema.",
      "Forbid the agent from correcting records, and send every record that fails validation to a human reviewer instead.",
    ],
    correct: [0],
    explanation:
      "A programmatic prerequisite only helps if it checks the condition that matters. The current gate checks that validation happened for the document, but the traces show that the payload changed after validation, so the record that was written was never validated. Binding the gate to the exact payload closes that gap and keeps automatic corrections. A prompt rule is probabilistic, a check after writing comes too late for a system that consumes records within seconds, and banning corrections gives up what the team wants.",
    optionExplanations: [
      "The gate now covers what is actually written, so a corrected record cannot reach the ERP without passing validation.",
      "The agent will usually comply, but a prompt cannot guarantee the second validation, so some invalid records still get through.",
      "The ERP has already consumed the record by then, so deleting it afterwards does not undo the damage.",
      "This keeps invalid records out, but it gives up the automatic fixes the team wants and sends simple cases to people.",
    ],
    source: examGuideSource(
      "1.4",
      "Implementing programmatic prerequisites that block downstream tool calls until prerequisite steps have completed",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote:
          "Each matching hook's callback function receives input about what's happening: the tool name, its arguments, the session ID, and other event-specific details.",
      },
    ],
  },
  {
    id: "core-d1-066",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      "Customers often raise three or four issues in one message. Your agent now splits such messages into items and investigates each item in parallel in its own subagent. Replies arrive in 9 seconds instead of 20, but customers are now asked for their email verification code up to four times per message, and get_customer hits its rate limit at peak hours. Replies must stay under 12 seconds. What should you change?",
    options: [
      "Investigate the items one after another in the main agent, so that the customer is verified only once for the whole message.",
      "Cache get_customer responses in the MCP server for five minutes, so that repeated lookups no longer count against the rate limit.",
      "Verify the customer once before splitting the message, and pass the verified customer record to each item's subagent.",
      "Ask for the code only in the first subagent, and let the other subagents continue once they see that a code was provided.",
    ],
    correct: [2],
    explanation:
      "Parallel investigation of separate items is right, but the items share one customer, so that shared context should be established once and handed to every investigation. Today each subagent starts from nothing and repeats the verification, which annoys customers and multiplies get_customer calls. Going back to sequential work removes the repeats but returns to about 20 seconds, which breaks the 12-second limit. Caching helps the rate limit but not the repeated code requests.",
    optionExplanations: [
      "Verification happens once, but the sequential run takes about as long as before, well above the 12-second limit.",
      "Fewer lookups reach the backend, but each subagent still asks the customer for a code, so the main complaint stays.",
      "One verification feeds every item, so the code is requested once and the items still run in parallel.",
      "Subagents do not see each other's conversations, so the others cannot know that a code was provided.",
    ],
    source: examGuideSource(
      "1.4",
      "Decomposing multi-concern customer requests into distinct items, then investigating each in parallel using shared context before synthesizing a unified resolution",
    ),
    docs: [
      {
        label: "Agent SDK docs: Subagents",
        url: "https://code.claude.com/docs/en/agent-sdk/subagents.md",
        quote:
          "The only content you pass from parent to subagent is the Agent tool's prompt string",
      },
    ],
  },
  {
    id: "core-d1-067",
    domain: "D1",
    objectives: [],
    scenario: "s5",
    question:
      "Your CI agent comments on pull requests; humans decide every merge. Each of its five prompt rules is skipped in about 1 of 400 runs. Which two belong in a hook? (Select 2)",
    options: [
      "Start every comment with a one-line summary of the issue.",
      "Never quote a line holding a credential in a comment.",
      "Never suggest deleting a failing test; suggest a fix instead.",
      "Never push commits to the default branch; only post comments.",
      "Explain the reasoning behind each finding in the comment.",
    ],
    correct: [1, 3],
    explanation:
      "Hooks fit rules whose occasional failure is not acceptable, because a prompt rule skipped in 1 of 400 runs will eventually fail. A quoted credential is exposed the moment the comment is posted, and a push to the default branch skips the human decision every merge needs. A suggestion to delete a test sounds strict, but it is only a comment that a human can ignore. A summary line costs little when missed, and well-explained reasoning is a quality goal that does no harm when it falls short now and then, so neither needs a guarantee.",
    optionExplanations: [
      "A missing summary line makes one comment less tidy; prompt guidance is enough for that.",
      "A leaked credential cannot be taken back, so the rule needs a guarantee, not a high compliance rate.",
      "It sounds strict, but humans decide every merge, so a bad suggestion does no harm before a person reads it.",
      "A push to the default branch bypasses the human merge decision, so it must be blocked every time, not only usually.",
      "A thin explanation weakens one comment but harms nothing before a human reads it, so prompt guidance is enough; it needs no guarantee.",
    ],
    source: examGuideSource(
      "1.5",
      "Choosing hooks over prompt-based enforcement when business rules require guaranteed compliance",
    ),
    docs: [
      {
        label: "Claude Code docs: Hooks guide",
        url: "https://code.claude.com/docs/en/hooks-guide.md",
        quote:
          "deterministic control: certain actions always happen rather than relying on the LLM to choose to run them.",
      },
    ],
  },
  {
    id: "core-d1-068",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      "Policy says your support agent may refund at most $300 per customer within 30 days; anything more needs a supervisor. A PreToolUse hook on process_refund enforces the $300 limit. An audit found 23 customers who received between $380 and $900 within one week, each through two or three refunds of $120 to $290, often for orders bundled in one complaint. What is the most appropriate change?",
    options: [
      "Lower the hook's per-call limit to $150, so that two refunds in a row can no longer add up to more than $300.",
      "Tell the agent in its system prompt never to split one complaint into several refunds, with examples of bundled orders.",
      "Add a PostToolUse hook that totals each customer's refunds and alerts a supervisor once the 30-day sum passes $300.",
      "Have the hook add the requested amount to the customer's refunds of the past 30 days and block totals above $300.",
    ],
    correct: [3],
    explanation:
      "An interception hook guarantees compliance only if it checks the rule as it is written. The policy limits the total per customer over 30 days, but the hook checks single calls, so several smaller refunds pass. Looking up the customer's recent refunds inside the hook and blocking when the total would exceed $300 enforces the actual rule before money moves. A lower per-call limit can still be split and blocks legitimate refunds, and an alert after the refund comes too late.",
    optionExplanations: [
      "Three refunds of $140 still pass, and legitimate single refunds between $150 and $300 are now blocked.",
      "The instruction lowers splitting, but prompt compliance is probabilistic and the rule needs a guarantee.",
      "The hook runs after the refund was executed, so it reports the breach instead of preventing it.",
      "The hook checks the 30-day total before each call, which is the rule the policy actually states.",
    ],
    source: examGuideSource(
      "1.5",
      "Hook patterns that intercept outgoing tool calls to enforce compliance rules (e.g., blocking refunds above a threshold)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote:
          "After performing any operations (logging, API calls, validation), your callback returns an output object that tells the agent what to do: allow the operation, block it, modify the input, or inject context into the conversation.",
      },
    ],
  },
  {
    id: "core-d1-069",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      'A PreToolUse hook blocks issue_goodwill_credit above $150 and routes the case to a supervisor; no credit above the limit has gone through since. Complaints rose, though: in 4% of these cases the agent had already told the customer something like "I\'ll credit you $240 right away" before the call was blocked. Finance needs the guarantee kept, and supervisors should get these cases without the customer feeling misled. What should you change?',
    options: [
      "Keep the hook and state the $150 limit and the supervisor route in the system prompt, so that the agent sets expectations first.",
      "Replace the hook with a clear rule in the system prompt, so that the agent stops promising credits it is not allowed to give.",
      "Make the hook's denial reason explain the limit, so that the agent can apologise and describe the supervisor route afterwards.",
      "Scan each agent message for amounts above $150 before it is sent, and replace those sentences with a neutral holding message.",
    ],
    correct: [0],
    explanation:
      "Hooks give deterministic guarantees, while prompt instructions shape behaviour with high but not perfect compliance. Here both are needed: the hook keeps the financial rule absolute, and the problem is what the agent says before the call, which only the prompt can influence. Telling the agent the limit and the route lets it set expectations, and a rare miss is still caught by the hook. A clearer denial reason helps only after the promise has been made.",
    optionExplanations: [
      "The hook still guarantees the limit, and the prompt lets the agent avoid promising what it cannot do.",
      "Without the hook, the limit depends on prompt compliance, which breaks finance's requirement.",
      "The explanation arrives after the agent has already promised the credit, so the customer still feels misled.",
      "Rewriting messages by pattern matching is fragile and treats the wording instead of letting the agent know the limit.",
    ],
    source: examGuideSource(
      "1.5",
      "The distinction between using hooks for deterministic guarantees versus relying on prompt instructions for probabilistic compliance",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote: "permissionDecisionReason tells the model why.",
      },
    ],
  },
  {
    id: "core-d1-070",
    domain: "D1",
    objectives: [],
    scenario: "s6",
    question:
      "Your extraction agent calls three MCP tools before it builds each invoice record: an OCR service, the ERP supplier lookup and a currency service. None of the three services can be changed this quarter. You plan to add a PostToolUse hook to the agent. Which two of these observed problems can that hook fix? (Select 2)",
    options: [
      "The final invoice record sometimes lacks the required currency field, so the downstream import rejects the whole record.",
      "The agent sometimes sends dates to the currency service as DD.MM.YYYY, which the service silently reads as MM.DD.YYYY.",
      "The currency service quotes some rates per 100 units and others per unit, and the agent applies them inconsistently.",
      "The OCR service misreads smudged digits in about 2% of scanned invoices, so those totals are already wrong in its result.",
      "The ERP lookup returns about 120 supplier fields of which the agent needs four, and long batches run out of context.",
    ],
    correct: [2, 4],
    explanation:
      "A PostToolUse hook transforms tool results before the model processes them. It can convert all rates to one unit, and it can cut a bloated result down to the fields the agent needs. The date problem with the currency service looks like a format issue too, but it lies in the outgoing call: by the time the result arrives, it is a plausible rate for the wrong day. A missing field in the agent's own output and digits that are wrong at the source are not format problems in a tool result.",
    optionExplanations: [
      "The gap is in the agent's output, not in a tool result; a schema for the final record addresses it.",
      "The wrong format is in the call the agent sends, and the result looks valid, so it has to be handled before the call, not after.",
      "The hook can convert every rate to one unit before the agent reads it, so the rates can no longer be applied inconsistently.",
      "The hook only sees a wrong number and cannot know the true value; this needs validation or human review.",
      "The hook can replace the result with the four needed fields before it fills the agent's context.",
    ],
    source: examGuideSource(
      "1.5",
      "Hook patterns (e.g., PostToolUse) that intercept tool results for transformation before the model processes them",
    ),
    docs: [
      {
        label: "Agent SDK docs: Hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote:
          "To replace the tool's output before Claude sees it, set updatedToolOutput, which works for built-in and MCP tools in both SDKs.",
      },
    ],
  },
  {
    id: "core-d1-071",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s5",
    question:
      'Your CI review runs one pass per changed file, then a cross-file pass. On a recent 22-file pull request, the per-file passes posted 17 comments such as "validate_order() is called but never defined" about functions defined in other changed files, and developers have started ignoring the bot. The cross-file pass caught the one real mismatch. Real cross-file bugs must still be found, and false positives must drop. What should you change?',
    options: [
      "Give every per-file pass the full text of all changed files, so that it can see where each called function is defined.",
      "Have the per-file passes leave references into other files unjudged and list them for the cross-file pass to check.",
      "Drop every finding about undefined or missing functions from the per-file output, so that this kind of comment disappears.",
      "Raise the confidence threshold for per-file comments, so that only findings the pass is very sure about get posted.",
    ],
    correct: [1],
    explanation:
      "Splitting a review works because each pass has a narrow job: per-file passes judge local issues, the integration pass judges how files fit together. The false positives come from per-file passes judging cross-file references they cannot see. Handing those references to the integration pass removes the noise and keeps them checked. Loading every file into each pass brings back the attention dilution the split was meant to avoid. Dropping the findings or filtering by confidence also hides truly undefined functions, and the passes were confident about these false ones.",
    optionExplanations: [
      "Each pass now reads all 22 files, which brings back the dilution the per-file split was built to avoid.",
      "Each pass stays local, and the references it cannot judge go to the pass that sees all files.",
      "This also hides calls to functions that really do not exist, so real bugs would go unreported.",
      "The passes cannot see the other files, so they can be confident and wrong; a threshold also suppresses real findings.",
    ],
    source: examGuideSource(
      "1.6",
      "Splitting large code reviews into per-file local analysis passes plus a separate cross-file integration pass to avoid attention dilution",
    ),
  },
  {
    id: "core-d1-072",
    domain: "D1",
    objectives: ["O10"],
    scenario: "s3",
    question:
      'Your research system serves two kinds of requests. A weekly competitor digest must always contain the same six sections in the same order, so that readers can compare weeks; ad-hoc questions such as "why did a rival cut its prices?" vary widely. Both run through a coordinator that plans its own subtasks. Digest sections now differ from week to week, while ad-hoc answers are rated well. Which two decisions should shape the redesign? (Select 2)',
    options: [
      "Build the digest in fixed steps, one per section, then a final step that puts the six sections in order.",
      "Move ad-hoc questions to a fixed sequence as well, so that both kinds of request share one predictable and auditable structure.",
      "Keep the adaptive coordinator for ad-hoc questions, and leave their planning as it works today.",
      "List the six sections in the coordinator's prompt for digests, so that it plans one subtask per section every week.",
      "Keep the coordinator for the digest and add a final check that reruns the whole digest whenever a section is missing.",
    ],
    correct: [0, 2],
    explanation:
      "The pattern should follow the workflow. The digest is predictable, with known sections and a fixed order, so a fixed chain produces the same structure every week. Ad-hoc questions are open-ended, and their good ratings show that adaptive planning suits them. Listing the sections in the coordinator's prompt makes the right structure more likely but still leaves it to the plan, and rerunning on a missing section adds cost without fixing the order.",
    optionExplanations: [
      "Known sections in a fixed order are a predictable task, so a fixed chain gives the same digest structure every week.",
      "Open-ended questions need steps chosen from what is found; a fixed sequence would cut those investigations short.",
      "Ad-hoc answers are rated well, and their next steps depend on intermediate findings, which is where adaptive planning fits.",
      "The coordinator still plans each week, so the sections and order remain likely rather than guaranteed.",
      "Reruns cost a full digest each time and do nothing to keep the sections in the same order.",
    ],
    source: examGuideSource(
      "1.6",
      "Selecting task decomposition patterns appropriate to the workflow: prompt chaining for predictable multi-aspect reviews, dynamic decomposition for open-ended investigation tasks",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Explicit prompt chaining (breaking a task into sequential API calls) is still useful when you need to inspect intermediate outputs or enforce a specific pipeline structure.",
      },
    ],
  },
  {
    id: "core-d1-073",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s2",
    question:
      "After a long billing investigation yesterday (the billing code is unchanged) and a quick typo fix today, claude --continue opens the typo session. How should you return reliably?",
    options: [
      "Avoid quick side sessions in that folder, so --continue finds the investigation.",
      "Start fresh and paste in yesterday's findings as a summary.",
      "Name such sessions and resume them by name with claude --resume.",
      "Run /clear in the typo session, so --continue falls back to the investigation.",
    ],
    correct: [2],
    explanation:
      "--continue always returns to the most recent session in the folder, so any later session takes its place. Naming a long investigation and resuming it by name brings back exactly that conversation, whatever ran in between. Avoiding side sessions is a fragile workaround, and starting fresh throws away context that is still valid, since nothing in the billing code changed. /clear starts yet another session, which then becomes the most recent one.",
    optionExplanations: [
      "It works only as long as nobody opens another session there, which is easy to break.",
      "Nothing in the billing code changed, so the old context is still valid and a summary loses detail for no reason.",
      "A named session can be resumed directly, no matter how many sessions ran since.",
      "/clear starts a new session, so --continue would open that empty session instead.",
    ],
    source: examGuideSource(
      "1.7",
      "Using --resume with session names to continue named investigation sessions across work sessions",
    ),
    docs: [
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote: "You can resume a named session with claude --resume <name>.",
      },
      {
        label: "Claude Code docs: Common workflows",
        url: "https://code.claude.com/docs/en/common-workflows.md",
        quote: "This resumes the most recent session in the current directory",
      },
    ],
  },
  {
    id: "core-d1-074",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s1",
    question:
      "Your support agent, built on the Agent SDK, lets customers come back to an open case within seven days. Every follow-up message starts a query() with continue: true, and all cases run from the same working directory. Whenever another customer has written in between, the follow-up gets answers that mention that customer's order. A follow-up must continue that case's own conversation, including what the agent already looked up. What should you change?",
    options: [
      "Store each case's session ID when the case starts, and resume exactly that ID when the customer writes again.",
      "Start each follow-up as a new session and give it the case notes, so that no conversation can mix with another.",
      "Send follow-ups through a single queue, so that only one customer's query() runs at a time and continue stays correct.",
      "Fork the most recent session for each follow-up, so that customers never write into a shared conversation.",
    ],
    correct: [0],
    explanation:
      "continue: true picks up the most recent session in the working directory, which is whichever customer wrote last, not the customer who is writing now. Resuming a specific conversation means tracking its ID and resuming that ID; the guide describes the same idea for Claude Code as resuming a named session. A queue does not help, because the most recent session is still another customer's. A new session with notes is safe but no longer continues the case's own conversation.",
    optionExplanations: [
      "Each case keeps its own ID, so a follow-up always returns to that case's conversation and tool results.",
      "No conversations mix, but the follow-up no longer continues the case's own conversation, as required.",
      "Even one at a time, the most recent session belongs to whoever wrote last, often another customer.",
      "The fork copies the most recent session, which can be another customer's conversation.",
    ],
    source: examGuideSource(
      "1.7",
      "Named session resumption using --resume <session-name> to continue a specific prior conversation",
    ),
    docs: [
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote:
          "Resume takes a specific session ID. You track the ID. Required when you have multiple sessions (for example, one per user in a multi-user app)",
      },
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote: "Continue finds the most recent session in the current directory.",
      },
    ],
  },
  {
    id: "core-d1-075",
    domain: "D1",
    objectives: [],
    scenario: "s5",
    question:
      "Your nightly CI job continues a long code-health review of the monorepo by resuming the previous night's session by its ID. The team has moved all CI to ephemeral runners, and there the resume fails because the session cannot be found. On the old persistent runner it worked well: the review builds on earlier findings, the day's three to five merged commits rarely touch the modules it covers, and engineers regularly resume the session to ask follow-up questions about the files and reasoning behind a finding, which a findings report would not carry. What should the nightly job do?",
    options: [
      "Have each run write its findings to a report and pass it to the next night's run, which then starts without the earlier history.",
      "Move the job back to a single persistent runner, so that the session files stay on the machine that created them.",
      "Persist the session between runs, through a session store or by saving and restoring the session file, so that any runner can resume it.",
      "Use --continue instead of the session ID, so that the job always picks up the most recent review session on the runner.",
    ],
    correct: [2],
    explanation:
      "Resuming fits when the earlier context is still mostly valid, as here: few commits touch the covered modules, and engineers rely on the full reasoning behind each finding. The resume fails only because session files are local to the machine that created them. A session store or a saved session file lets any ephemeral runner resume. A summary report would also work across runners, but it drops the reasoning engineers ask about.",
    optionExplanations: [
      "The docs note that passing results into a fresh session is often more robust than moving transcripts, but here the context is still valid and engineers rely on the reasoning behind each finding, which the report drops.",
      "This would work, but the team has moved all CI to ephemeral runners, so it undoes that decision instead of solving the problem.",
      "With the session stored outside the runner, the resume works on any machine and keeps the still-valid context.",
      "On a fresh ephemeral runner there is no earlier session to continue, so --continue fails in the same way.",
    ],
    source: examGuideSource(
      "1.7",
      "Choosing between session resumption (when prior context is mostly valid)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote: "Session files are local to the machine that created them.",
      },
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote:
          "To resume a session on a different host (CI workers, ephemeral containers, serverless), pass a session store or move the session file.",
      },
    ],
  },
  {
    id: "core-d1-076",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s2",
    question:
      "After an hour of analysis in Claude Code, you fork the session twice to try two refactorings of the order module: one splits it into services, the other keeps one module with new interfaces. Both forks work in the same checkout. The services fork's tests now fail on interface changes it never made, and its diff mixes edits from both approaches. Both explorations should still start from the shared analysis. What should you change?",
    options: [
      "Drop the forks and try both refactorings one after another in the original session, reverting the files in between.",
      "Start two new sessions in separate checkouts and repeat the hour of analysis in each of them before refactoring.",
      "Fork once more from the original session, so that each approach starts again from a clean copy of the analysis.",
      "Run each fork in its own git worktree, so both keep the shared analysis but their edits stay apart.",
    ],
    correct: [3],
    explanation:
      "Forking gives each approach its own copy of the conversation from the shared analysis, but the files on disk are still shared, so both forks edit the same checkout. A separate worktree per fork keeps the conversations branched and the edits apart. Note: the guide describes fork_session for divergent approaches; the current docs add that a fork branches the conversation, not the filesystem. Another fork in the same checkout repeats the problem, and new sessions lose the shared baseline.",
    optionExplanations: [
      "One session carries assumptions from the first attempt into the second, and the comparison becomes sequential.",
      "The edits stay apart, but the hour of analysis is repeated twice and the two runs no longer share one baseline.",
      "A new fork copies the conversation again, but it still edits the same files as the others.",
      "Each fork keeps the shared analysis in its conversation, and its own worktree keeps its edits separate.",
    ],
    source: examGuideSource(
      "1.7",
      "fork_session for creating independent branches from a shared analysis baseline to explore divergent approaches",
    ),
    docs: [
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote:
          "Forking branches the conversation history, not the filesystem. If a forked agent edits files, those changes are real and visible to any session working in the same directory.",
      },
      {
        label: "Claude Code docs: Common workflows",
        url: "https://code.claude.com/docs/en/common-workflows.md",
        quote: "Each git worktree is a separate checkout on its own branch",
      },
    ],
  },
  {
    id: "core-d1-077",
    domain: "D1",
    objectives: ["O02"],
    scenario: "s4",
    question:
      "Your developer agent, built on the Agent SDK, spent yesterday tracing a memory leak in the ingestion service. Overnight, a refactoring moved most of the service's code into new modules, so today's run will start a new session from a summary instead of resuming. Which two items belong in that summary? (Select 2)",
    options: [
      "The line numbers of every suspicious allocation found yesterday, so that the new session can go straight to each spot.",
      "The findings confirmed so far, described by function and behaviour, so they can be found in the moved code.",
      "Yesterday's full conversation pasted into the prompt, so that the new session sees every step of the earlier reasoning.",
      "A short note that the code was refactored, without further detail, so that the new session explores the service anew.",
      "The hypotheses still unchecked and the causes already ruled out, so that the work goes on without repeating checks.",
    ],
    correct: [1, 4],
    explanation:
      "A fresh session works from a structured summary because yesterday's tool results no longer match the code. The summary should carry what stays true after a move: confirmed findings described by function and behaviour, and the state of the investigation, meaning what is open and what is ruled out. Line numbers look precise but point into code that has moved, pasting the whole conversation fills the context with a day of outdated exploration instead of a summary, and a bare note throws away a day of findings.",
    optionExplanations: [
      "The refactoring moved the code, so yesterday's line numbers now point to the wrong places.",
      "Findings tied to functions and behaviour survive a move and can be located again in the new modules.",
      "This is not a summary: it costs a large part of the context and brings back the outdated tool results a fresh start is meant to avoid.",
      "The new session would start almost from zero and repeat a day of work it could have built on.",
      "Open hypotheses and ruled-out causes tell the new session where to continue and what not to repeat.",
    ],
    source: examGuideSource(
      "1.7",
      "Choosing between session resumption (when prior context is mostly valid) and starting fresh with injected summaries (when prior tool results are stale)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Sessions",
        url: "https://code.claude.com/docs/en/agent-sdk/sessions.md",
        quote:
          "Capture the results you need (analysis output, decisions, file diffs) as application state and pass them into a fresh session's prompt.",
      },
    ],
  },
  {
    id: "core-d1-078",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      'Last sprint your support agent\'s loop was changed to save tokens. Since then, the tool_result blocks in its traces hold strings such as "lookup_order: ok", and Claude calls lookup_order two or three times for the same order, and in 7% of conversations it quotes delivery dates that appear in no tool output. Token use per conversation has risen, not fallen. What should you change?',
    options: [
      "Add a rule to the system prompt that forbids calling the same tool twice for one order, so that the repeated lookups stop.",
      "Cap each conversation at eight tool calls, so that repeated lookups can no longer drive token use per conversation any higher.",
      "Replace the loop with a fixed sequence of get_customer followed by lookup_order, so that each tool runs exactly once.",
      "Send back the fields the agent needs from each tool, such as status and delivery date, as the content of the tool result.",
    ],
    correct: [3],
    explanation:
      "Claude can only reason with what the loop sends back. A short status string tells it that a call worked but not what it found, so Claude calls the tool again or fills the gap with an invented date, and the extra calls cost more tokens than they save. Returning the relevant data as the tool result lets it use the information in its next step; keeping only the needed fields still keeps the context small. A rule against repeated calls treats the symptom and leaves Claude without the data.",
    optionExplanations: [
      "Claude would stop repeating calls but still lack the data, so it would guess even more often.",
      "An arbitrary cap cuts off conversations without giving Claude the information it is missing.",
      "A fixed sequence gives up model-driven tool choice and still sends back no data to reason with.",
      "With the actual fields in the tool result, Claude can use them in its next step instead of asking again or guessing.",
    ],
    source: examGuideSource(
      "1.1",
      "Adding tool results to conversation context between iterations so the model can incorporate new information into its reasoning",
    ),
    docs: [
      {
        label: "Claude API docs: How tool use works",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works.md",
        quote:
          "Claude never receives your implementation; it only receives the schema you provided and the result you returned.",
      },
    ],
  },
  {
    id: "core-d1-079",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      'Your support agent has a code check in front of process_refund that is meant to ensure identity verification comes first. An audit of last month found two problems: 11 refunds went to customers for whom get_customer had returned "verification failed", and store credits issued through issue_store_credit rose fourfold for unverified customers. The 80% first-contact resolution target must hold. Which TWO changes should you make? (Select 2)',
    options: [
      "Add a line to the system prompt telling the agent never to issue refunds or store credits before the customer has been verified.",
      "Route every refund and every store credit to a human agent, so that no money moves until a person has checked the identity.",
      "Let the check pass only after a successful verification result, so that a get_customer call that failed no longer counts.",
      "Run get_customer again before every tool call in the conversation, so that each action works from a freshly confirmed identity.",
      "Put the same verification check in front of issue_store_credit and any other tool that moves money or value to a customer.",
    ],
    correct: [2, 4],
    explanation:
      "Both findings are gaps in the code check, not in the prompt. The refunds after failed verifications show that the check accepts any get_customer call, whatever its result, and the rise in store credits shows that issue_store_credit is not covered at all. Passing only on a successful result, and checking every tool that moves value, enforces the prerequisite deterministically. Re-verifying before every call is the tempting over-correction: it adds friction for verified customers without closing either gap faster.",
    optionExplanations: [
      "A prompt rule lowers the rate but cannot guarantee the order; this is where programmatic enforcement is needed.",
      "Routing all refunds to people closes the gap but sacrifices first-contact resolution, which the stem requires.",
      "A failed verification no longer satisfies the check, so refunds go only to confirmed customers.",
      "Repeated verification adds steps for verified customers and still leaves the store credit tool unchecked.",
      "Store credits move value too; the same prerequisite closes the path around the refund check.",
    ],
    source: examGuideSource(
      "1.4",
      "Implementing programmatic prerequisites that block downstream tool calls until prerequisite steps have completed",
    ),
  },
  {
    id: "core-d1-080",
    domain: "D1",
    objectives: [],
    scenario: "s1",
    question:
      "Your support agent calls get_customer, an MCP tool owned by the billing team, which returns the full card number and date of birth with every record. Compliance requires that neither value ever enters the model's context, while the agent must still see the card's last four digits to confirm a payment method with the customer. The billing team cannot change the tool this year. What should you do?",
    options: [
      "Add a rule to the system prompt that the agent must never repeat card numbers or dates of birth in any of its replies to customers.",
      "Add a PreToolUse hook on get_customer that strips the card number and birth date fields from the request it sends.",
      "Add a PostToolUse hook that cuts the card number down to its last four digits and drops the birth date before Claude sees the result.",
      "Route customer lookups through a separate subagent that reads the full record and passes the main agent a short summary of it.",
    ],
    correct: [2],
    explanation:
      "The sensitive values arrive in the tool's result, so the guarantee has to act on that result before the model processes it. A PostToolUse hook transforms the output in code: the agent receives only the last four digits, and neither the full number nor the birth date reaches its context. A prompt rule leaves both values in the context and only limits what Claude repeats, and a subagent still holds the full record in its own context.",
    optionExplanations: [
      "The values would still be in the model's context; the rule only limits what Claude says.",
      "The request carries only the lookup key; the sensitive fields come back in the result, after this hook has run.",
      "The hook rewrites the result in code before the model sees it, keeping only what the agent needs.",
      "The subagent still receives the full card number and birth date in its own context.",
    ],
    source: examGuideSource(
      "1.5",
      "Hook patterns (e.g., PostToolUse) that intercept tool results for transformation before the model processes them",
    ),
    docs: [
      {
        label: "Claude Code docs: Agent SDK hooks",
        url: "https://code.claude.com/docs/en/agent-sdk/hooks.md",
        quote:
          "To replace the tool's output before Claude sees it, set updatedToolOutput, which works for built-in and MCP tools in both SDKs.",
      },
    ],
  },
  {
    id: "core-d1-081",
    domain: "D1",
    objectives: ["O07"],
    scenario: "s1",
    question:
      "Your agent must cut the support platform's monthly model spend by 20% without lowering first-contact resolution. How should it break down this task?",
    options: [
      "First find which call types cost most per resolved ticket, start there, and revise the plan as results come in.",
      "Apply one fixed checklist of savings to every component, in the same order each time.",
      "Ask each team to estimate the savings in its own component, then implement the proposals with the largest estimates first and keep that order.",
      "Move the call type that is easiest to change to a smaller model first, then measure and continue.",
    ],
    correct: [0],
    explanation:
      "Cutting spend across a whole platform is an open-ended task: nobody knows yet where the money goes or which changes affect resolution. Mapping the spend first, starting with the largest items and revising the plan as findings come in puts effort where it pays off. A fixed checklist spends equal effort everywhere, unchecked estimates rank by guesses and never adapt to what the first changes reveal, and starting with whatever is easiest to change may save little while still risking the resolution target.",
    optionExplanations: [
      "Finding the costly parts first, then prioritizing and adapting, fits a task whose structure is not known yet.",
      "A fixed sequence ignores where the spend actually is and what each step reveals.",
      "It ranks by impact, but the estimates are unchecked and the plan never adapts to what the first changes reveal.",
      "Ease of change says nothing about where the spend is; the first step may save little and still affect resolution.",
    ],
    source: examGuideSource(
      "1.6",
      "first mapping structure, identifying high-impact areas, then creating a prioritized plan that adapts as dependencies are discovered",
    ),
  },
];
