/* Domain 2 of the core catalog (see catalog.ts) */
import type { Question } from "../../types";
import { examGuideSource } from "./catalog";

export const D2_QUESTIONS: Question[] = [
  {
    id: "core-d2-001",
    domain: "D2",
    scenario: "s3",
    question:
      "The document analysis subagent has a single generic tool, analyze_document(document_id, instructions), which it uses to pull figures from reports, to summarize papers and to check whether a claim is supported by a source. The synthesis agent expects a fixed result structure for each of these tasks, but results arrive in many different shapes, and claim checks sometimes come back as plain summaries. What is the best way to redesign the tool interface?",
    options: [
      "Keep analyze_document, but expand its description with detailed examples of how to phrase the instructions parameter for each kind of task.",
      "Add few-shot examples to the subagent's system prompt that show the expected output for figure extraction, summaries and claim checks.",
      "Have the synthesis agent convert every incoming result with an extra Claude call into the structure it expects for that kind of task.",
      "Replace it with three tools, one per task, each taking only the inputs that task needs and returning its own defined result structure.",
    ],
    correct: [3],
    explanation:
      "The tool interface is what the model uses to choose and fill in a tool. A single tool with a free-text instructions parameter has no contract: the model has to invent the task and the output shape on every call, which explains the varying results. Purpose-specific tools, each with only the inputs its task needs and a defined result structure, make the choice obvious and give the synthesis agent predictable output for each kind of task. Note: the API docs also recommend consolidating closely related operations into one tool with a fixed action parameter; that differs from one tool whose free-text parameter leaves both the task and the output shape open.",
    optionExplanations: [
      "A better description helps the model phrase instructions, but one tool with a free-text parameter still has no fixed output contract per task.",
      "Few-shot examples can make outputs more consistent, but one tool still cannot offer task-specific parameters and a fixed schema for each task.",
      "An extra conversion call adds cost and latency and treats the symptom; the unclear interface remains.",
      "Purpose-specific tools with defined input and output contracts give each task a clear interface, so the model picks the right one and results have a predictable shape.",
    ],
    source: examGuideSource(
      "2.1",
      "Splitting generic tools into purpose-specific tools with defined input/output contracts",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Consolidate related operations into fewer tools. Rather than creating a separate tool for every action (create_pr, review_pr, merge_pr), group them into a single tool with an action parameter.",
      },
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Fewer, more capable tools reduce selection ambiguity and make your tool surface easier for Claude to navigate.",
      },
    ],
  },
  {
    id: "core-d2-002",
    domain: "D2",
    scenario: "s1",
    question:
      'When process_refund cannot complete a refund, it returns the text "Operation failed", whether the payment service timed out, the order ID was malformed, or the refund violates the 30-day return policy. Logs show that the agent retries policy rejections up to five times and then tells customers that "a technical problem occurred", which leads to many repeat contacts. How should the tool report a refund that is rejected because it violates the return policy?',
    options: [
      "As an error with the category transient, isRetryable set to true and a suggested backoff, so that the agent waits a while before trying the refund again.",
      "As a validation error that asks the agent to collect the order ID and the purchase date from the customer again before calling the tool once more.",
      "As an error that identifies it as a policy rejection, marks it as not worth retrying, and gives a reason the agent can explain to the customer.",
      "With the generic message as before, while the detailed cause is logged on the server so support staff can look it up when the customer calls back.",
    ],
    correct: [2],
    explanation:
      "The agent cannot react sensibly to an error it cannot tell apart from others. A policy rejection is a business-rule violation: retrying will never succeed, and the customer needs to hear why. Returning it as an error that is clearly identified, marked as not retryable and accompanied by a customer-friendly reason lets the agent stop retrying and explain the decision, while genuine timeouts can still be retried.",
    optionExplanations: [
      "A policy rule will not change after a backoff, so marking it as transient and retryable produces exactly the wasted retries seen in the logs.",
      "The input was valid; asking the customer for the same data again does not change a policy decision and frustrates the customer.",
      "Business-rule violations should come back as non-retryable with a customer-friendly explanation, so the agent stops retrying and can tell the customer why.",
      "The agent still cannot distinguish this error from a timeout, so the retries and the misleading message to the customer remain.",
    ],
    source: examGuideSource(
      "2.2",
      "Including retriable: false flags and customer-friendly explanations for business rule violations",
    ),
    docs: [
      {
        label: "MCP specification: Tools",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md",
        quote:
          "Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters:",
      },
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          'Write instructive error messages. Instead of generic errors such as "failed", include what went wrong and what Claude should try next',
      },
    ],
  },
  {
    id: "core-d2-003",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s4",
    question:
      "Your team of twelve developers wants everyone to have the same GitHub MCP server in Claude Code as soon as they clone the repository. Each developer has a personal access token in an environment variable. Security policy forbids secrets in version control. In addition, two developers want to try an experimental internal MCP server without affecting anyone else. Which configuration meets all of these requirements?",
    options: [
      "Add both servers to the project's .mcp.json with the token referenced as ${GITHUB_TOKEN}, and ask everyone else to ignore the experimental server's tools.",
      "Have every developer add the GitHub server with their own token to ~/.claude.json, and add the experimental server there as well for the two developers.",
      "Add the GitHub server to the project's .mcp.json with the token referenced as ${GITHUB_TOKEN}, and the experimental server to the two developers' ~/.claude.json.",
      "Add the GitHub server to the project's .mcp.json with ${GITHUB_TOKEN}, and the experimental server to .mcp.json on a branch only the two developers use.",
    ],
    correct: [2],
    explanation:
      "Each requirement points to a different configuration mechanism. Servers the whole team needs belong in the project-scoped .mcp.json, which is shared through version control. Environment variable expansion such as ${GITHUB_TOKEN} lets that file reference each developer's own token without committing it. Personal or experimental servers belong in the user-scoped ~/.claude.json. Putting them into .mcp.json would affect everyone, because tools from all configured servers are available to the agent at the same time. Note: in the current Claude Code docs, ~/.claude.json holds both the default local scope (this project only, suggested for experiments) and the user scope; either keeps the experiment personal.",
    optionExplanations: [
      "Tools from all configured servers are available to the agent at the same time, so the experimental server would affect everyone's sessions.",
      "User-level configuration is not shared through the repository, so new developers do not get the server when they clone it.",
      "Project scope shares the GitHub server through the repository, environment variable expansion keeps the token out of version control, and user scope keeps the experiment personal.",
      "Personal experiments then depend on a branch, can leak to everyone when that branch is merged, and user-level configuration is the intended place for them.",
    ],
    source: examGuideSource(
      "2.4",
      "Environment variable expansion in .mcp.json (e.g., ${GITHUB_TOKEN}) for credential management without committing secrets",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Check .mcp.json into version control so everyone on your team gets the same MCP tools and services.",
      },
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Use local scope for personal development servers, experimental configurations, or servers with credentials you don't want in version control.",
      },
    ],
  },
  {
    id: "core-d2-004",
    domain: "D2",
    objectives: ["O33"],
    scenario: "s3",
    question:
      "To keep the research system flexible, every subagent can use all 14 available tools, from web search and document fetching to database queries and chart rendering. The logs show that the document analysis subagent runs new web searches in about a quarter of its runs, fetching sources the coordinator already provided, and that the report-writing subagent sometimes queries the database for figures instead of using the analysed results. What is the most effective change?",
    options: [
      "Rewrite the descriptions of all 14 tools so that each one states clearly which subagent should use it and in which situations.",
      "Give each subagent only the tools that its role requires, and route needs outside that role through the coordinator.",
      "Add a section to each subagent's system prompt that lists the tools it is allowed to use and asks it to ignore all others.",
      "Merge the 14 tools into four generic tools with flexible parameters, so that every subagent has fewer tools to choose from.",
    ],
    correct: [1],
    explanation:
      "When agents can reach tools outside their specialization, they tend to use them, and the more tools they see, the less reliable their selection becomes. Restricting each subagent to the tools of its role removes the wrong choices entirely: an analysis agent without search tools cannot start new searches. Requests outside the role go through the coordinator, which keeps control of the information flow. Better descriptions or prompt rules only make misuse less likely.",
    optionExplanations: [
      "Clearer descriptions help selection, but each agent still sees 14 options, many outside its role, so misuse stays possible.",
      "Scoped tool access removes cross-role tools and reduces the number of decisions each agent has to make.",
      "A prompt list is guidance the model may not follow, while the unwanted tools remain available.",
      "Merging unrelated tools into generic ones with free-form parameters blurs their contracts; consolidation helps only for closely related operations with a defined action parameter, and it still leaves cross-role tools available.",
    ],
    source: examGuideSource(
      "2.3",
      "Restricting each subagent's tool set to those relevant to its role, preventing cross-specialization misuse",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "Enforce constraints by limiting which tools a subagent can use",
      },
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Fewer, more capable tools reduce selection ambiguity and make your tool surface easier for Claude to navigate.",
      },
    ],
  },
  {
    id: "core-d2-005",
    domain: "D2",
    objectives: ["O34"],
    scenario: "s4",
    question:
      "Your developer productivity agent connects to an internal MCP server that gives access to about 600 architecture and runbook documents. Traces show that in every session the agent first spends 8 to 12 tool calls listing folders and running searches just to find out which documents exist, before it starts the engineer's actual task. The document collection changes weekly. How can you remove this exploration overhead most effectively?",
    options: [
      "Add a list_folder tool that returns one folder level per call, so that the agent can browse the collection systematically instead of searching.",
      "Maintain a hand-written index of the documents in CLAUDE.md and update it whenever the documentation team publishes changes.",
      "Improve the search tool's description with an overview of the document types that exist, so that the agent's searches become more targeted.",
      "Have the MCP server publish its list of available documents as a resource that the agent can read in one step at the start of a session.",
    ],
    correct: [3],
    explanation:
      "MCP resources exist for this purpose: they expose a content catalog, such as a documentation hierarchy, so that the agent knows what data is available without making exploratory tool calls. Because the server provides the catalog, it stays current when the collection changes each week. A browsing tool or a better search description makes discovery tidier but still leaves it to exploratory tool calls, and a hand-maintained index goes out of date. Note: in Claude Code, resources are offered through @-mentions and built-in resource tools rather than injected automatically; one catalog read replaces the exploratory calls.",
    optionExplanations: [
      "Systematic browsing is tidier than free searching, but the agent still has to discover the catalog through a series of tool calls in every session.",
      "A manual index works at first but drifts out of date with weekly changes and duplicates what the server already knows.",
      "More targeted searches are still exploratory calls; the agent still has to search to learn what exists.",
      "A resource gives the agent visibility into the available documents directly, and the server keeps it up to date.",
    ],
    source: examGuideSource(
      "2.4",
      "Exposing content catalogs as MCP resources to give agents visibility into available data without requiring exploratory tool calls",
    ),
    docs: [
      {
        label: "MCP specification: Resources",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/resources.md",
        quote:
          "Resources allow servers to share data that provides context to language models, such as files, database schemas, or application-specific information.",
      },
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Claude Code automatically provides tools to list and read MCP resources when servers support them",
      },
    ],
  },
  {
    id: "core-d2-006",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s4",
    question:
      'The agent has to change the request timeout of the payments service in a 900-line YAML file that defines six services copied from one template. Every Edit attempt returns the error "Found 6 matches of the string to replace", and the agent keeps retrying with the same text. The six blocks are identical except for the service name on their first line, about 40 lines above each timeout. Only the payments block may change. What should the agent do?',
    options: [
      "Read the whole file, change the timeout inside the payments block, and write the complete updated content back with Write.",
      "Use Grep to find the line number of the timeout in the payments block, then call Edit for that line so only that occurrence changes.",
      "Retry Edit with the option to replace all matches, since every timeout line in the file has exactly the same text anyway.",
      "Split the YAML file into six smaller files, one per service, so that each timeout line becomes unique and Edit can be used.",
    ],
    correct: [0],
    explanation:
      "Edit changes text by matching a unique anchor. The error shows that the text around the timeout appears six times; the only unique anchor would be a fragile block of about 40 lines reaching up to the service name. The reliable fallback is to read the full file, make the change in the right block, and write the complete content back. This changes only the payments block and leaves the other five services untouched.",
    optionExplanations: [
      "Read plus Write is the fallback when Edit cannot find a unique anchor, and it changes exactly the intended block.",
      "Edit matches text, not line numbers (general knowledge about the tool), so a line number from Grep does not make the match unique.",
      "Replacing all matches would also change the timeouts of the five other services.",
      "Restructuring the configuration is a large, risky change to work around a tool limitation that Read and Write already solve.",
    ],
    source: examGuideSource(
      "2.5",
      "Using Read to load full file contents followed by Write when Edit cannot find unique anchor text",
    ),
  },
  {
    id: "core-d2-007",
    domain: "D2",
    scenario: "s1",
    question:
      "During a 20-minute database incident, your support agent told 140 customers that no orders exist for their account, and many of them assumed their purchase had failed and ordered again. In the traces from the incident window, every lookup_order call returned an empty list with a success status, exactly as it does for customers who have never ordered. How should lookup_order report its results?",
    options: [
      'Return isError with the message "Operation failed" whenever the database query does not complete, and an empty list otherwise.',
      "Cache the last successful result for each customer inside the tool, and return it whenever the database cannot be reached.",
      "Keep the tool as it is, but have the agent ask for an order number whenever the list is empty, before saying that no orders exist.",
      'Keep the empty list for queries that ran, and return a retryable "database unreachable" error when the query failed.',
    ],
    correct: [3],
    explanation:
      'An empty list should mean "the query ran and found nothing"; a timeout means "we do not know". When both look the same, the agent cannot tell a real absence of orders from a failed lookup, and customers get wrong information. A proper error that says what happened and that a retry may succeed lets the agent retry or explain a temporary problem, while valid empty results keep their meaning.',
    optionExplanations: [
      "Flagging the failure is an improvement, but a generic message gives the agent no basis for deciding whether to retry or what to tell the customer.",
      "Cached results can be outdated and hide the incident, so customers may get answers that no longer match their orders.",
      "Asking for an order number helps a little, but during the incident that lookup fails the same way, and the agent still cannot tell why.",
      "Separating access failures from valid empty results lets the agent react correctly to each case.",
    ],
    source: examGuideSource(
      "2.2",
      "Distinguishing between access failures (needing retry decisions) and valid empty results",
    ),
    docs: [
      {
        label: "Agent SDK docs: Custom tools",
        url: "https://code.claude.com/docs/en/agent-sdk/custom-tools.md",
        quote: "is_error marks this as a failed call rather than odd-looking data.",
      },
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          'Instead of generic errors such as "failed", include what went wrong and what Claude should try next (for example, "Rate limit exceeded. Retry after 60 seconds.").',
      },
    ],
  },
  {
    id: "core-d2-008",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s4",
    question:
      "Your team connected an MCP server whose code_search tool queries a semantic index of the monorepo, including call graphs and code ownership. Its description lists only the two input parameters, query and limit. Two weeks later, traces show the agent still uses Grep for 90% of questions about code and often misses callers that are wired through dependency injection. What is the most likely cause, and the best fix?",
    options: [
      "The description gives no reason to prefer code_search; describe what it returns that a text search cannot, such as injected callers and call graphs.",
      "The agent has too many overlapping tools; remove Grep, so that code_search remains the only tool for questions about code.",
      "No instruction mentions code_search; add a rule to CLAUDE.md that the agent must use it for every question about code.",
      "The name code_search sounds generic; rename it to search_code_advanced, so that it stands out against Grep.",
    ],
    correct: [0],
    explanation:
      "The agent chooses tools based on their descriptions. A description that only lists parameters says nothing about why the MCP tool is better than the built-in Grep, which the model already knows well, so it keeps using Grep. Describing the tool's capabilities and outputs gives the agent a reason to pick it for questions that need call graphs or injected callers, while Grep stays available for exact text matches.",
    optionExplanations: [
      "A description of capabilities and outputs is what lets the agent prefer the more capable MCP tool for the right questions.",
      "Grep is still the right tool for exact text matches; removing it trades one problem for another.",
      "A rule may increase usage, but it forces code_search even for simple text matches and leaves the agent without information about what the tool returns.",
      "A name hints at capability, but without a description of the results, the agent still cannot tell when the tool is the better choice.",
    ],
    source: examGuideSource(
      "2.4",
      "Enhancing MCP tool descriptions to explain capabilities and outputs in detail, preventing the agent from preferring built-in tools",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Provide extremely detailed descriptions. This is by far the most important factor in tool performance.",
      },
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Any important caveats or limitations, such as what information the tool does not return if the tool name is unclear.",
      },
    ],
  },
  {
    id: "core-d2-009",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s1",
    question:
      'Last week three changes went live: a new sentence in the system prompt, "Always check the customer\'s account status first"; a new returns_portal tool; and an update to a newer model version. No tool descriptions were changed. General questions used to be answered with the faq_lookup tool. Since then, the agent calls get_customer at the start of every conversation, including questions about opening hours or shipping costs. This adds two seconds of latency and fails for guest users. returns_portal is only called for return requests, as intended. What is the most likely cause, and the fix?',
    options: [
      "The description of get_customer is too broad; rewrite it so that it states clearly that the tool is only for account-specific requests.",
      "The newer model calls tools more eagerly than the old one; roll back the model update until the behavior has been analyzed.",
      "The new instruction ties every request to get_customer; reword it so that it applies only when a request concerns the customer's account.",
      "faq_lookup is now used too rarely; add few-shot examples that show the agent answering general questions with faq_lookup first.",
    ],
    correct: [2],
    explanation:
      'The agent now calls exactly the tool that the new instruction names, for every request, while the new tool behaves as intended, which points to the prompt rather than the model. An absolute instruction such as "always check the account status first" can override otherwise clear tool descriptions and create an association between every request and get_customer. Scoping it to account-related requests restores the intended tool selection.',
    optionExplanations: [
      "The description did not change, and the behavior started together with the new instruction.",
      "A model change is possible, but the pattern matches the new instruction precisely, and a rollback would also lose the benefits of the update.",
      "System prompt wording can override well-written tool descriptions; scoping the instruction removes the unintended association.",
      "Examples might reduce the effect, but they work against the instruction instead of fixing it.",
    ],
    source: examGuideSource(
      "2.1",
      "Reviewing system prompts for keyword-sensitive instructions that might override well-written tool descriptions",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "If your prompts were designed to reduce undertriggering on tools or skills, these models might now overtrigger. The fix is to soften any aggressive language.",
      },
    ],
  },
  {
    id: "core-d2-010",
    domain: "D2",
    objectives: ["O33"],
    scenario: "s4",
    question:
      'Your developer productivity agent has a generic run_sql tool on the engineering metadata database, which it uses to look up service owners, on-call rotations and configuration values. Last month it ran an UPDATE statement while "tidying up" stale data, and several of its queries scanned whole tables for 40 seconds, slowing down production dashboards. Traces show it has used run_sql only for these three kinds of lookups. What is the best change?',
    options: [
      "Add a rule to the system prompt that run_sql may only be used for SELECT statements with a WHERE clause.",
      "Keep run_sql, but connect it with a read-only database user, so that the agent can no longer change any data.",
      "Replace run_sql with three narrow tools, such as get_service_owner, that take validated parameters and run fixed queries.",
      "Remove run_sql and let engineers look these values up themselves, since database access is too risky for an agent.",
    ],
    correct: [2],
    explanation:
      "A generic SQL tool gives the agent far more power than its three lookups require, which made both the accidental update and the expensive scans possible. Replacing it with narrow tools that accept validated parameters and run fixed, efficient queries limits the agent to exactly what it needs. Writes become impossible, query cost becomes predictable, and the tool interfaces also make it clearer when to use which lookup.",
    optionExplanations: [
      "A prompt rule is guidance the model may not follow, and a SELECT with a WHERE clause can still scan whole tables.",
      "A read-only user prevents writes, but arbitrary queries can still run full-table scans that slow down production.",
      "Constrained tools with fixed queries prevent both writes and expensive scans while keeping the lookups the agent needs.",
      "Removing the tool eliminates the risk but also the value; the lookups can be offered safely with narrower tools.",
    ],
    source: examGuideSource("2.3", "Replacing generic tools with constrained alternatives"),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "Enforce constraints by limiting which tools a subagent can use",
      },
    ],
  },
  {
    id: "core-d2-011",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s4",
    question:
      "Every developer's agent on your team needs two integrations: reading and posting Slack messages, and triggering your company's internal deployment approval flow. A teammate proposes custom MCP servers for both, estimated at two weeks of work plus ongoing maintenance. A maintained community MCP server for Slack exists and supports reading and posting; it passed your security team's third-party review last month. How should you proceed?",
    options: [
      "Use the community server for Slack and build a custom server only for the deployment approval flow, both configured for the whole team.",
      "Build custom servers for both, since third-party code in an agent that can post messages is a supply-chain risk for the team.",
      "Use the community server for Slack configured in your own ~/.claude.json, and add the custom deployment server to the project.",
      "Use the community server for Slack and drop the deployment integration, letting engineers trigger approvals manually instead.",
    ],
    correct: [0],
    explanation:
      "Slack is a standard integration, and a maintained community server that passed the security review already covers it, so building it again adds cost and maintenance without benefit. The deployment approval flow is specific to the company, which is where a custom server is worth the effort. Both belong in the project configuration, because every developer's agent needs them.",
    optionExplanations: [
      "Reusing the reviewed community server for the standard integration and building only the team-specific one saves effort where it is safe to.",
      "The supply-chain concern is real in general, but this server already passed the security review, so rebuilding it adds two weeks for no gain.",
      "A server in your personal ~/.claude.json is not shared with the team, so the other developers' agents would not get Slack.",
      "Dropping the deployment integration avoids building it but fails the requirement that the agent can trigger approvals.",
    ],
    source: examGuideSource(
      "2.4",
      "Choosing existing community MCP servers over custom implementations for standard integrations",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Directory connectors use the same MCP infrastructure as Claude Code, so you can add any remote server listed there with claude mcp add.",
      },
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Check .mcp.json into version control so everyone on your team gets the same MCP tools and services.",
      },
    ],
  },
  {
    id: "core-d2-012",
    domain: "D2",
    objectives: ["O17"],
    scenario: "s4",
    question:
      'An engineer asks your agent: "Where is the loyalty discount applied during checkout?" The repository has 1,400 Python files. The agent\'s trace shows that it listed all files with Glob and then read them in alphabetical order; after 120 files, the context was nearly full and the answer still missing. The engineer expects an answer within a few minutes. How should the agent approach questions like this?',
    options: [
      'Glob for files whose names contain "checkout" or "discount", read all of them in full, and answer from what they contain.',
      "Search file contents for discount-related names first, open only the matching files, and read onward through the modules they call.",
      "Read every file as before, but write a short summary of each one to a scratchpad file so that the context does not fill up.",
      "Delegate reading the whole repository to an Explore subagent, so that the main conversation only receives the final summary.",
    ],
    correct: [1],
    explanation:
      "Reading files without a lead wastes context and time on code that has nothing to do with the question. Searching the contents for relevant names finds the places where the discount actually appears; reading those files and following the modules they call then builds understanding step by step, only where it matters. This answers the question in minutes and keeps the context focused.",
    optionExplanations: [
      "File names are a weak signal: the logic may live in files like pricing_rules.py, and reading every match in full still wastes context.",
      "A content search finds the relevant code directly, and reading onward from there builds understanding incrementally.",
      "Summaries save context, but reading 1,400 files still takes far longer than the few minutes the engineer expects.",
      "An Explore subagent protects the main context, but it would still read the entire repository, which is slow and costly.",
    ],
    source: examGuideSource(
      "2.5",
      "starting with Grep to find entry points, then using Read to follow imports and trace flows",
    ),
    docs: [
      {
        label: "Claude Code docs: Common workflows",
        url: "https://code.claude.com/docs/en/common-workflows.md",
        quote: "Exploring a large codebase fills your context with file reads.",
      },
    ],
  },
  {
    id: "core-d2-013",
    domain: "D2",
    scenario: "s4",
    question:
      'Your team\'s update_ticket MCP tool returns isError with the text "Request failed" in two situations: when the requested status is not one the workflow allows, and when the service account lacks permission for the project. Traces show the agent responding to both the same way: it keeps trying different status names, up to eight attempts, and then tells the engineer the ticket system is down. How should the tool report these errors?',
    options: [
      "Return the HTTP status code from the ticket system with each error, so that the agent can look up what the code means.",
      "Keep the message, but limit the agent to two attempts per ticket, after which it must ask the engineer for help.",
      "Return the full list of statuses the workflow allows with every error, so that the agent can pick a valid one next time.",
      "Say in each error whether the input or the access was the problem and whether another attempt could succeed, with a short reason.",
    ],
    correct: [3],
    explanation:
      "The two failures need opposite reactions. An invalid status is a validation error: the agent can correct the input and try again with an allowed value. A missing permission fails no matter how often it is retried and has to be reported to a person. When the tool says which kind of problem occurred, whether another attempt could succeed, and why, the agent can fix the input in one case and explain the access problem in the other.",
    optionExplanations: [
      "A bare status code leaves the agent to interpret it, and similar codes are often used for different problems.",
      "A retry limit reduces wasted attempts but still treats both errors alike and still produces a misleading message.",
      "The list helps with the invalid status, but the agent still cannot recognize the permission problem and keeps retrying it.",
      "Telling input errors from access errors, with retry guidance, lets the agent react correctly to each.",
    ],
    source: examGuideSource(
      "2.2",
      "validation errors (invalid input), business errors (policy violations), and permission errors",
    ),
    docs: [
      {
        label: "MCP specification: Tools",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md",
        quote: "Input validation errors (e.g., date in wrong format, value out of range)",
      },
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          'Instead of generic errors such as "failed", include what went wrong and what Claude should try next',
      },
    ],
  },
  {
    id: "core-d2-014",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s4",
    question:
      "Your team added an internal ticketing MCP server to the project's .mcp.json, with its token referenced as ${TICKETS_TOKEN}. Most developers can use its tools, but on two machines every ticket tool call fails with an authentication error, and Claude starts calling the ticket API with curl through Bash instead. Both developers pulled the latest commit. What is the best first step?",
    options: [
      "Copy the server entry with a hard-coded token into the two developers' personal ~/.claude.json files, so that it works for them.",
      "Add a sentence to CLAUDE.md telling Claude to use the ticketing MCP tools instead of calling the ticket API through Bash.",
      "On the two machines, check the server's warnings in /mcp or claude mcp list and whether TICKETS_TOKEN is set.",
      "Remove the server from .mcp.json and give everyone a shell script that calls the ticket API, so that all machines behave the same.",
    ],
    correct: [2],
    explanation:
      "Configured servers and their tools are picked up from the shared .mcp.json, but the credentials come from each developer's environment. If TICKETS_TOKEN is not set on a machine, Claude Code warns about the missing variable and still loads the server with the unexpanded ${TICKETS_TOKEN} text, so every call fails authentication there. Checking the server's warnings and the variable on the affected machines finds this before anything is changed for the team.",
    optionExplanations: [
      "A hard-coded token in personal files is a security risk and hides the actual cause instead of finding it.",
      "An instruction does not fix the failing authentication, so the ticket tools keep failing on these machines.",
      "The server warnings and the environment variable show why the tools fail only on these machines.",
      "Dropping the server removes a working integration for everyone because of a local problem on two machines.",
    ],
    source: examGuideSource(
      "2.4",
      "Environment variable expansion in .mcp.json (e.g., ${GITHUB_TOKEN}) for credential management without committing secrets",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "If a referenced environment variable isn't set and has no default value, the config still loads: Claude Code reports a missing-variable warning for that server in claude mcp list output and uses the unexpanded ${VAR} text as-is.",
      },
    ],
  },
  {
    id: "core-d2-015",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s4",
    question:
      "An engineer asks the agent to list every RSpec file in a large monorepo. All of them end in _spec.rb, spread across many directories. Which tool fits best?",
    options: [
      "Glob with a pattern such as **/*_spec.rb.",
      "Grep for files that require spec_helper.",
      "Read each directory's files one by one.",
      "Bash with a script that walks the whole tree.",
    ],
    correct: [0],
    explanation:
      "The request is about file names, not file contents, so a path pattern answers it directly. Glob matches files by name or extension across directories, so **/*_spec.rb returns exactly the spec files in one call. Searching contents, reading files one by one or writing a custom script all do more work and are less precise for a question about names.",
    optionExplanations: [
      "Glob matches file paths by pattern, which is exactly what a naming convention asks for.",
      "A content search depends on a convention inside the files and misses specs that load helpers differently.",
      "Reading files one by one is slow and fills the context with content nobody asked for.",
      "A custom script works but replaces a built-in tool that does this directly and reliably.",
    ],
    source: examGuideSource(
      "2.5",
      "Glob for file path pattern matching (finding files by name or extension patterns)",
    ),
  },
  {
    id: "core-d2-016",
    domain: "D2",
    objectives: ["O37"],
    scenario: "s3",
    question:
      "Each research run must start with get_research_brief, which returns the client's scope and a list of sources the client has excluded; the search tools need both as input. In 5% of runs the coordinator starts searching straight away, and those reports cite excluded sources. The team wants a fix that uses only request settings, without writing hook code, and the coordinator runs on a model that supports forced tool use. What should you configure?",
    options: [
      "Add a sentence to the coordinator's system prompt that get_research_brief must always be the first tool it calls in a run.",
      'Set tool_choice to "any" on the first request of each run, so that the coordinator must begin with a tool call of some kind.',
      "Force get_research_brief through tool_choice on the first request, then return to automatic tool choice for the following turns.",
      "Merge get_research_brief into each search tool, so that every search loads the brief again before it queries any source.",
    ],
    correct: [2],
    explanation:
      'The brief has to be loaded first every time, so the order should be set by the request rather than requested in the prompt. Forcing get_research_brief with tool_choice on the first request guarantees that the scope and exclusions are known before anything else; afterwards the coordinator chooses tools freely, now with the data the search tools need. "any" only guarantees that some tool is called. Note: the current API docs say forced tool use is not supported on every model and setting; where it is not, the same guarantee needs a programmatic check instead.',
    optionExplanations: [
      "A prompt instruction makes the order more likely but not certain, which the 5% already show.",
      '"any" guarantees a tool call, not which tool, so a search can still come first.',
      "Forcing the specific tool first and then returning to automatic choice guarantees the order and keeps flexibility later.",
      "Merging changes tool code, which the constraint excludes; it would also repeat the same call for every search.",
    ],
    source: examGuideSource(
      "2.3",
      "Using tool_choice forced selection to ensure a specific tool is called first",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "In some cases, you might want Claude to use a specific tool to answer the user's question, even if Claude would otherwise answer directly without calling a tool.",
      },
    ],
  },
  {
    id: "core-d2-017",
    domain: "D2",
    objectives: ["O17"],
    scenario: "s4",
    question:
      "Before removing the legacy function send_email, an engineer asks the agent to list all its callers. Grep for send_email finds 4 call sites, but production logs show the function being invoked from 11 places. The file notifications/__init__.py imports send_email, and most of the unexplained calls come from modules that import from the notifications package. How should the agent find all callers?",
    options: [
      "First find every name under which the notifications package passes the function on, then search the codebase for each of those names.",
      "Repeat the Grep for send_email with case-insensitive matching and a wider file filter, so that unusual spellings are found too.",
      "Read every file that imports anything from the notifications package, from top to bottom, and note each place that sends an email.",
      'Glob for files with "email" or "mail" in their names and read them, since callers of an email function are likely to be found there.',
    ],
    correct: [0],
    explanation:
      "The direct search misses callers that reach the function through the wrapper's own names. Tracing usage across a wrapper module means first identifying every name it exports for the function, for example aliases such as notify_user, and then searching for each of those names across the codebase. That finds all call sites with a few targeted searches instead of reading large parts of the code.",
    optionExplanations: [
      "Identifying the exported aliases first and then searching each name finds callers that use the wrapper.",
      "Different casing does not match calls made under another name, so callers using the package's own names stay missing.",
      "Reading every importing file may work, but it is slow, fills the context and can still miss indirect paths.",
      "File names say little about where a function is called, so this both misses callers and reads unrelated files.",
    ],
    source: examGuideSource(
      "2.5",
      "Tracing function usage across wrapper modules by first identifying all exported names, then searching for each name across the codebase",
    ),
  },
  {
    id: "core-d2-018",
    domain: "D2",
    objectives: ["O34"],
    scenario: "s4",
    question:
      "You are designing an MCP server for your platform team's agent. It should give the agent access to five capabilities: the service dependency map, the library of operational runbooks, creating an incident ticket, restarting a service, and computing and saving a cost forecast. Engineers complain that today the agent spends many calls just discovering what exists. Which TWO capabilities should be exposed as resources rather than tools? (Select 2)",
    options: [
      "Computing a cost forecast for a service from its metrics and saving the forecast for the finance team.",
      "The service dependency map, as browsable content describing which service calls which.",
      "Creating an incident ticket with a title, a severity and an affected service.",
      "The library of operational runbooks, as a catalog of documents the agent can look into.",
      "Restarting a service after the agent has diagnosed that it is unhealthy.",
    ],
    correct: [1, 3],
    explanation:
      "Resources suit content that the agent should be able to see and browse, such as catalogs and reference material; tools suit actions and parameterized operations that the model decides to invoke. The dependency map and the runbook library are content catalogs, so exposing them as resources lets the agent see what exists without exploratory calls. Creating tickets, restarting services and computing and saving forecasts are actions, so they belong to tools. Note: the MCP specification also has resource templates for parameterized read-only data; the guide frames catalogs as resources and actions as tools.",
    optionExplanations: [
      "Computing and saving a forecast is an operation with a side effect, so it fits a tool.",
      "A dependency map is reference content to browse, which resources are designed for.",
      "Creating a ticket changes state, so it is an action and belongs to a tool.",
      "A runbook library is a content catalog, so exposing it as a resource avoids exploratory calls.",
      "Restarting a service is an action with side effects and belongs to a tool.",
    ],
    source: examGuideSource("2.4", "MCP resources as a mechanism for exposing content catalogs"),
    docs: [
      {
        label: "MCP specification: Resources",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/resources.md",
        quote: "Resources in MCP are designed to be application-driven",
      },
      {
        label: "MCP specification: Tools",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md",
        quote: "Tools in MCP are designed to be model-controlled",
      },
    ],
  },
  {
    id: "core-d2-019",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s4",
    question:
      'Your agent helps engineers investigate incidents through an MCP tool search_logs(query), described as "Searches application logs." In 35% of calls the backend answers "invalid query syntax": the agent sends questions such as "errors in payment service yesterday", while the backend expects field:value filters and an ISO 8601 time range. Each failed call costs a full extra round trip, and the team wants most queries to succeed on the first attempt. What is the most effective fix?',
    options: [
      "Rename the parameter from query to filter_expression, so that the agent understands that it must send filters rather than questions.",
      "Make the tool return a detailed syntax error with the expected format, so that the agent can correct its query on the next attempt.",
      "Rewrite the description to document the field:value grammar and the ISO 8601 range, with two sample queries and what an empty result means.",
      "Put a separate model call in front of the tool that translates the agent's natural-language question into valid filter syntax.",
    ],
    correct: [2],
    explanation:
      'The agent can only form valid inputs if the tool description tells it what valid input looks like. "Searches application logs" names the purpose but not the query format, so the agent guesses natural language. Documenting the syntax, the time format, an example and the edge cases lets it build a valid query on the first call. A new parameter name only hints at the format, and better error messages help recovery, but every query would still fail once first.',
    optionExplanations: [
      "A clearer parameter name hints at filters, but it does not document the grammar, the time format or the edge cases.",
      "Detailed errors help the second attempt, but the requirement is success on the first one.",
      "A description with input format, example and edge cases gives the agent what it needs to call the tool correctly.",
      "An extra translation call adds latency and cost for a problem a better description solves.",
    ],
    source: examGuideSource(
      "2.1",
      "The importance of including input formats, example queries, edge cases, and boundary explanations in tool descriptions",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Provide extremely detailed descriptions. This is by far the most important factor in tool performance.",
      },
    ],
  },
  {
    id: "core-d2-020",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s3",
    question:
      'Since fetch_url was added, your research agent still often passes full URLs to search_web, described as "Finds information on the web," and gets search results instead of the page. What is the best fix?',
    options: [
      "Remove search_web, so that the agent always uses fetch_url instead.",
      "Describe search_web as taking keywords and point to fetch_url for known URLs.",
      "Make search_web reject any query containing a URL with an error.",
      'Add the system prompt line "Use fetch_url for web pages." to the agent.',
    ],
    correct: [1],
    explanation:
      'The agent picks tools by their descriptions, and "Finds information on the web" fits a known URL just as well as a search. Stating what input search_web expects and pointing to fetch_url for known addresses draws the boundary where the agent makes its choice. Rejecting URLs only turns a wrong call into a failed one, and a short prompt line can create new keyword associations without fixing the overlapping description.',
    optionExplanations: [
      "Removing search_web leaves the agent unable to search when it has no URL.",
      "A description that states the expected input and names the alternative removes the overlap where the choice is made.",
      "An error stops wrong results but still costs a wasted call each time and does not tell the agent which tool to use.",
      "A keyword-based prompt line may misroute other requests that mention web pages and leaves the vague description in place.",
    ],
    source: examGuideSource(
      "2.1",
      "Writing tool descriptions that clearly differentiate each tool's purpose, expected inputs, outputs, and when to use it versus similar alternatives",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote: "When it should be used (and when it shouldn't)",
      },
    ],
  },
  {
    id: "core-d2-021",
    domain: "D2",
    objectives: [],
    scenario: "s1",
    question:
      'During a flash sale, your inventory MCP tool check_stock hits the warehouse API\'s rate limit for a few seconds at a time and then returns isError with the text "check_stock error". Traces show two reactions: in some conversations the agent calls check_stock again immediately, up to eight times in a row, which prolongs the rate limiting; in others it tells the customer that the item is out of stock. What should check_stock return in this situation?',
    options: [
      "An error marked as temporary and retryable, with how long to wait before the next attempt and a short note the agent can pass on.",
      "An empty stock list, so that the agent treats the item as unavailable for the moment and stops calling the warehouse API.",
      "The last cached stock level, presented as the current one, so that the customer gets an answer without another API call.",
      "A JSON-RPC protocol error for every failure, so that the MCP client rather than the agent decides how to handle it.",
    ],
    correct: [0],
    explanation:
      '"check_stock error" tells the agent neither whether retrying makes sense nor when, so it either hammers the API or gives up and guesses. Marking the error as temporary and retryable, with a wait time, lets the agent retry once at the right moment and keep the customer informed. An empty list and a stale value presented as current both give the customer wrong information, and a protocol error carries no category the agent could act on.',
    optionExplanations: [
      "Category, retry hint and a customer-friendly note let the agent wait briefly and retry instead of hammering or guessing.",
      "An empty list turns a short outage into a false out-of-stock answer.",
      "A cached value passed off as current can be wrong in exactly the moments a sale moves stock fastest.",
      "A protocol error hides the failure type from the agent and gives it nothing to decide on.",
    ],
    source: examGuideSource(
      "2.2",
      "The difference between retryable and non-retryable errors, and how returning structured metadata prevents wasted retry attempts",
    ),
    docs: [
      {
        label: "MCP specification: Tools",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md",
        quote: "They are reported in tool results with `isError: true`:",
      },
    ],
  },
  {
    id: "core-d2-022",
    domain: "D2",
    objectives: ["O37"],
    scenario: "s1",
    question:
      "An email triage agent reads each incoming support email and must end every run by calling route_to_billing, route_to_technical or route_to_sales. The pipeline cannot reply to senders. In 6% of emails the agent writes a text reply instead, such as a question about which product is meant, and those emails stay unrouted until someone notices. Ambiguous emails may go to any queue, since staff can re-route them, and the pipeline runs on a model that supports forced tool use. What fixes this most reliably?",
    options: [
      "Force route_to_technical with tool_choice, since technical questions make up the largest share of the ambiguous emails.",
      "Add a system prompt rule that the agent must never ask questions and must always finish by calling one of the routing tools.",
      "Keep automatic tool choice and, when a response contains no routing call, send it back once with a request for a routing decision.",
      'Set tool_choice to "any", so that every response must call one of the routing tools while the agent still picks which one.',
    ],
    correct: [3],
    explanation:
      'The pipeline needs a tool call in every response, but which of the three tools is a decision the agent should keep. "any" guarantees a tool call without fixing the tool, so ambiguous emails still land in some queue. Forcing one specific tool removes the agent\'s routing decision, and a prompt rule or a single re-prompt keeps a residual failure rate. Note: the current API docs say "any" and forced tool choice return an error on some newer models; there, the docs recommend automatic tool choice, optionally with strict tool use, so a re-prompt in code like option C is the fallback there.',
    optionExplanations: [
      "Forcing one tool guarantees a call but sends every email to the technical queue.",
      "A prompt rule lowers the rate of text replies but does not guarantee a tool call.",
      "A re-prompt in code catches most misses, but the second attempt can also come back as text.",
      '"any" guarantees a routing call and leaves the choice of queue to the agent.',
    ],
    source: examGuideSource(
      "2.3",
      'Setting tool_choice: "any" to guarantee the model calls a tool rather than returning conversational text',
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "`any` tells Claude that it must use one of the provided tools, but doesn't force a particular tool.",
      },
    ],
  },
  {
    id: "core-d2-023",
    domain: "D2",
    objectives: ["O13"],
    scenario: "s5",
    question:
      "Your repository's .mcp.json connects Claude Code to Jira and Slack, which developers use daily. The project's .claude/settings.json pre-approves the Jira and Slack tools so that developers are not prompted. Your CI review job runs claude -p in the same checkout and should only read code and print findings. In 3 of the last 200 runs, it created Jira tickets for findings or posted to the team's Slack channel. Developers must keep both servers in their local sessions. How should you configure the CI review?",
    options: [
      "Add a sentence to the CI prompt saying that the review must never create tickets or post messages, only print its findings.",
      "Remove .mcp.json from the repository and ask each developer to configure the Jira and Slack servers locally in their user settings.",
      "Revoke the CI service account's Jira and Slack tokens, so that the calls fail with an error when the review tries to make them.",
      "Limit the CI run to code-reading tools and remove every MCP tool from it with command-line flags, leaving the project files unchanged.",
    ],
    correct: [3],
    explanation:
      "The review needs only to read code, so the CI invocation should give it only those tools and deny the MCP tools it inherits from the project configuration. Restricting tools per run keeps the servers available to developers while making out-of-role actions impossible in CI. A prompt sentence leaves a residual failure rate, removing the shared configuration hurts developers, and revoked tokens produce failing calls the agent may retry or report confusingly.",
    optionExplanations: [
      "A prompt instruction lowers the rate but cannot guarantee that no ticket is created.",
      "Developers would lose the shared configuration they rely on.",
      "Failing calls still reach the tools, and the agent wastes turns on errors.",
      "Restricting the run's tools and denying MCP tools removes the possibility of out-of-role actions in CI.",
    ],
    source: examGuideSource(
      "2.3",
      "Scoped tool access: giving agents only the tools needed for their role, with limited cross-role tools for specific high-frequency needs",
    ),
    docs: [
      {
        label: "Claude Code docs: CLI reference",
        url: "https://code.claude.com/docs/en/cli-reference.md",
        quote: 'and `"mcp__*"` removes every MCP tool',
      },
    ],
  },
  {
    id: "core-d2-024",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s4",
    question:
      "You added your prototype MCP server to the project's .mcp.json for your own experiments. Now every teammate is asked to approve a server they never use, and it fails to connect for them. Where should it be configured instead?",
    options: [
      "In the project's .claude/settings.json, outside of .mcp.json.",
      "In the project CLAUDE.md, as setup steps for whoever wants it.",
      "In .mcp.json, with a ${VAR} that only your machine sets.",
      "In your own configuration in ~/.claude.json, not in the project.",
    ],
    correct: [3],
    explanation:
      'Project-level .mcp.json is for servers the whole team shares; personal and experimental servers belong in your own configuration in ~/.claude.json, where they stay private to you. Any file committed to the repository reaches every teammate, and an environment variable only you set still leaves the server in everyone\'s configuration, where it fails. CLAUDE.md gives instructions to Claude, it does not configure servers. Note: the current docs call the default scope of claude mcp add "local" (this project only) and "user" the scope for all projects; both are stored in ~/.claude.json.',
    optionExplanations: [
      "Project settings are shared through the repository just like .mcp.json.",
      "CLAUDE.md holds instructions for Claude and does not register MCP servers.",
      "The server stays in every teammate's configuration, still asks for approval and fails where the variable is unset.",
      "Your own configuration keeps the experimental server private to you.",
    ],
    source: examGuideSource(
      "2.4",
      "Configuring personal/experimental MCP servers in user-scoped ~/.claude.json",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "A local-scoped server loads only in the project where you added it and stays private to you.",
      },
    ],
  },
  {
    id: "core-d2-025",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s4",
    question:
      "An engineer asks your agent which files under src/auth/ changed in the last three commits. Which built-in tool fits this best?",
    options: [
      "Glob with src/auth/** to list the files in that folder.",
      'Grep for "auth" across the repository\'s file contents.',
      "Bash, running git log for those commits limited to src/auth/.",
      "Read on each file in src/auth/ to compare their contents.",
    ],
    correct: [2],
    explanation:
      "The question is about version history, which only git can answer; neither file names nor file contents show what changed in which commit. Running git through Bash for the last three commits, limited to the folder, answers it directly (general knowledge: git log can be restricted to a path). Glob lists files, Grep searches contents, and Read shows the current state, none of which reveals changes.",
    optionExplanations: [
      "Glob lists the files that exist, not which of them changed.",
      "Content search does not show commit history.",
      "Git history through Bash answers which files the commits touched.",
      "Reading current contents cannot show what was changed.",
    ],
    source: examGuideSource(
      "2.5",
      "Select and apply built-in tools (Read, Write, Edit, Bash, Grep, Glob)",
    ),
  },
  {
    id: "core-d2-026",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s1",
    question:
      'Your support agent has two tools, search_kb ("Searches knowledge.") and search_tickets ("Searches support data."). search_kb covers product manuals; search_tickets covers past customer tickets. In 25% of conversations the agent searches the wrong one, in both directions: manuals when the customer asks whether others have reported the same problem, and past tickets when the customer asks how to configure a feature. Which two changes most directly reduce this misrouting? (Select 2)',
    options: [
      "Add a sentence to the system prompt saying that search_kb should always be tried first for any question.",
      "Rewrite both descriptions to say what each tool searches, what it returns, and when to use it instead of the other.",
      "Rename search_kb to search_product_manuals, so that its name already says which content it covers.",
      "Add a third tool, search_all, that queries both sources at once for cases where the agent is unsure.",
      "Add a few examples of ticket-history questions to the system prompt, each showing a call to search_tickets.",
    ],
    correct: [1, 2],
    explanation:
      'The agent picks tools by name and description, and both currently say almost nothing about their content. Descriptions that state what each tool covers and when to prefer it, together with a name that reflects the content, remove the overlap at its source. A blanket "try search_kb first" rule creates a new bias, a combined tool adds a third overlapping option, and examples in the system prompt cover only the questions they show while the vague descriptions remain.',
    optionExplanations: [
      "A fixed preference sends ticket questions to the manuals even more often.",
      "Specific descriptions with boundaries give the agent the information it selects tools by.",
      "A descriptive name reinforces the boundary between the two tools.",
      "A catch-all tool adds a third overlapping choice instead of clarifying the two.",
      "Examples cover only ticket-history questions; misroutes in the other direction and the vague descriptions remain.",
    ],
    source: examGuideSource(
      "2.1",
      "Renaming tools and updating descriptions to eliminate functional overlap (e.g., renaming analyze_content to extract_web_results with a web-specific description)",
    ),
  },
  {
    id: "core-d2-027",
    domain: "D2",
    objectives: [],
    scenario: "s1",
    question:
      "Your order-management MCP server is being updated to return structured errors with an isRetryable flag. The agent will retry a call with the same input, after a short wait, whenever that flag is true. For which two failures should the server set isRetryable to true? (Select 2)",
    options: [
      "The payment service did not answer within the 10-second timeout.",
      "The refund was rejected because the order is outside the 30-day return window.",
      "The service account is not permitted to modify orders in this region.",
      "The payment service rejected the refund because the order has already been refunded in full.",
      "The warehouse API returned a rate-limit error and asked the client to wait two seconds.",
    ],
    correct: [0, 4],
    explanation:
      "Retrying the same call only helps when the cause is temporary, as with a timeout or a rate limit that clears after a short wait. A policy rejection, a missing permission and an order that is already refunded will fail again in exactly the same way. These should be marked as not retryable; the agent then explains the policy, escalates the access problem or reports the existing refund instead of repeating the call.",
    optionExplanations: [
      "A timeout is transient, so the same call may succeed shortly after.",
      "A policy rejection is a business error that will not change on retry.",
      "A permission error persists until someone changes the access rights.",
      "The order is already fully refunded, so the same call will fail again; the agent should tell the customer about the existing refund instead.",
      "A rate limit clears after the requested wait, so retrying makes sense.",
    ],
    source: examGuideSource(
      "2.2",
      "The difference between retryable and non-retryable errors, and how returning structured metadata prevents wasted retry attempts",
    ),
  },
  {
    id: "core-d2-028",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s5",
    question:
      'Your CI review job flags pull requests that lower line coverage below 80% or by more than 2 points. Its MCP tool get_coverage is described as "Returns coverage for a module." and returns JSON such as {"line_rate": 0.83, "delta": -0.4}, where delta is in percentage points. In 30% of runs the review reports "coverage 0.83% is below 80%", and some reviews call a 0.4-point drop a 40% loss. The coverage dashboard also reads this JSON, so its format must stay unchanged. What is the best fix?',
    options: [
      "Change the server so that it returns whole percentages for both fields, so that the values match the thresholds that the review prompt uses.",
      "Extend the tool description to name each returned field and its unit: line_rate as a fraction from 0 to 1, delta in percentage points.",
      "Add a second Claude call that checks every coverage statement in the review against the raw tool output before the comment is posted.",
      "Rename the tool to get_coverage_ratio, so that its name tells the agent that the values it returns are ratios rather than percentages.",
    ],
    correct: [1],
    explanation:
      "A tool description should explain what the tool returns, not only what it does. Here the agent sees two numbers in different units with no explanation, so it guesses and guesses wrong. Documenting each field and its unit fixes the cause where the agent reads it, and the JSON stays as it is for the dashboard. Changing the output is ruled out by that constraint, and a new name can only describe one of the two units.",
    optionExplanations: [
      "This would fix the agent's reading, but the stem says the dashboard reads the same JSON and the format must not change.",
      "Descriptions should cover what the tool returns; naming each field and its unit removes both misreadings without touching the JSON.",
      "A checking call adds cost and latency to every review and treats the symptom, while the undocumented output stays the cause.",
      "A name can hint at ratios, but delta is in percentage points, so the name would mislead about the second field and still explain neither.",
    ],
    source: examGuideSource(
      "2.1",
      "Writing tool descriptions that clearly differentiate each tool's purpose, expected inputs, outputs, and when to use it versus similar alternatives",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "A detailed plain text description of what the tool does, when it should be used, and how it behaves.",
      },
    ],
  },
  {
    id: "core-d2-029",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s6",
    question:
      'Your invoice extraction agent converts foreign amounts with the tool convert_currency(amount, from, to, date), described as "Converts an amount between currencies." Traces show two failure patterns. In 14% of calls the backend rejects from values such as "€" or "$". And an audit found that 9% of converted amounts used the rate of the payment due date, while finance policy requires the rate of the invoice issue date. The team wants calls to succeed on the first attempt. Which two changes address these failures most directly? (Select 2)',
    options: [
      "Add a JSON schema pattern of three capital letters to from and to, so that the backend rejects symbols before the conversion is attempted.",
      "State in the description that from and to take ISO 4217 codes such as EUR, and that a dollar sign is resolved from the vendor's country.",
      "Add an example of the returned object to the description, showing the converted amount, the rate used and the source of the rate.",
      "Add a step before the agent that replaces every currency symbol in the invoice text with a code, using a fixed table of symbols and codes.",
      "State in the description that date means the invoice issue date, because the rate of that day is the one the conversion must use.",
    ],
    correct: [1, 4],
    explanation:
      "A description should say what each parameter means and what format it expects. The two failures map to exactly these gaps: the currency parameters do not say that codes are expected or how to resolve an ambiguous symbol, and the date parameter does not say which date it means. A schema pattern only turns the first failure into a rejected call and a second attempt, and a fixed symbol table cannot tell which dollar is meant.",
    optionExplanations: [
      "The pattern catches symbols earlier, but the call still fails and needs another attempt, and the agent still does not know which code to use.",
      "Documenting the expected codes, with a rule for the ambiguous dollar sign, lets the agent send valid values on the first call.",
      "Describing the output is good practice, but both failures happen in the inputs, before any result comes back.",
      "A fixed table cannot decide whether a dollar sign means US, Canadian or Australian dollars, and the date problem remains.",
      "Saying which date the parameter means stops the agent from choosing the due date.",
    ],
    source: examGuideSource(
      "2.1",
      "The importance of including input formats, example queries, edge cases, and boundary explanations in tool descriptions",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote: "What each parameter means and how it affects the tool's behavior",
      },
    ],
  },
  {
    id: "core-d2-030",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s1",
    question:
      'Your support agent uses check_warranty(serial_number), described as "Checks warranty status for a serial number." It returns {"status": "not_found"} both for invalid serials and for devices sold through retail partners, whose warranties are only in partner_warranty_lookup. In 9% of warranty conversations the agent tells customers that no warranty exists; all of these devices were partner sales, and the agent never called partner_warranty_lookup. The same MCP server also serves the returns agent and the sales agent. What is the best fix?',
    options: [
      "Describe in check_warranty that it covers direct sales only, and that partner-sold devices return not_found there and are found with partner_warranty_lookup.",
      "Add a rule to the support agent's system prompt saying that every not_found from check_warranty must be followed by partner_warranty_lookup.",
      "Make check_warranty return isError for every not_found, so that the agent treats the result as a failure and does not report it as fact.",
      "Rename partner_warranty_lookup to fallback_warranty_lookup, so that the agent sees it as the natural next step after a failed warranty check.",
    ],
    correct: [0],
    explanation:
      "The description leaves out an important limitation: what the tool does not cover and which tool does. Stating that limitation and the follow-up tool in the description fixes the gap where every agent reads it, which matters because three agents share the server. A prompt rule reaches only the support agent. Marking every not_found as an error misreports genuinely invalid serials and still does not say where to look, and a new name alone does not explain when the fallback applies.",
    optionExplanations: [
      "Documenting the tool's limitation and the tool that covers the rest gives all three agents the boundary they are missing.",
      "This helps the support agent, but the returns and sales agents use the same tools and would keep making the mistake.",
      "An invalid serial is a valid empty result, not a failure, and the error still does not tell the agent which tool to try.",
      "A name suggests an order but does not say which devices the first tool misses, so the agent still cannot tell when to switch.",
    ],
    source: examGuideSource("2.1", "edge cases, and boundary explanations in tool descriptions"),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Any important caveats or limitations, such as what information the tool does not return if the tool name is unclear.",
      },
    ],
  },
  {
    id: "core-d2-031",
    domain: "D2",
    objectives: [],
    scenario: "s3",
    question:
      "Your document analysis subagent sends each PDF to a parsing service. During the service's rolling deploys, about 1 in 10 calls returns HTTP 503 for a few seconds, and the same call works shortly afterwards. Today each failure goes straight to the coordinator, which re-plans the subtask and starts the subagent again, so runs take 35% longer than planned. A few documents are password-protected and fail every time. How should failures be handled?",
    options: [
      "Have the subagent retry every failed document until it parses, however long that takes, so that the coordinator always receives a complete analysis.",
      "Keep reporting each failure to the coordinator, but let it re-send only the failed document instead of re-planning and restarting the subtask.",
      "Switch the subagent to a second parsing service whenever the first one returns an error, so that no failure ever needs to reach the coordinator.",
      "Let the subagent absorb short outages with a few spaced retries, and pass up only documents that stay unreadable, with its finished analyses and retry history.",
    ],
    correct: [3],
    explanation:
      "Brief outages are best absorbed where they occur: a few spaced retries in the subagent resolve them without involving the coordinator. Documents that still fail go up together with the finished analyses and what was tried, so the coordinator can decide whether to proceed without them or ask for another copy. Retrying without a limit hangs on the password-protected files, and a second service cannot open them either.",
    optionExplanations: [
      "Retrying is right for the 503s, but without a limit the subagent never finishes on the password-protected documents.",
      "This makes the coordinator's reaction cheaper, but it still handles outages that the subagent could resolve with a short retry.",
      "A second service adds cost and complexity, and the password-protected documents fail there too, so some failures must still be reported.",
      "Local retries absorb the brief outages, and the coordinator gets only the cases it must decide, with enough context to decide them.",
    ],
    source: examGuideSource(
      "2.2",
      "Implementing local error recovery within subagents for transient failures, propagating to the coordinator only errors that cannot be resolved locally along with partial results and what was attempted",
    ),
    docs: [
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          "Claude might then call the tool again with a new tool_use block, so limit how many retries your loop allows.",
      },
    ],
  },
  {
    id: "core-d2-032",
    domain: "D2",
    objectives: [],
    scenario: "s5",
    question:
      "Your CI review's MCP tool fetch_pr_diff fails when the Git host times out. The review agent should see the failure and decide what to do. How should the server report it?",
    options: [
      "As a JSON-RPC protocol error with an error code.",
      "As a successful result containing an empty diff.",
      "As a tool result with isError true and the cause.",
      "As a success result whose text says it failed.",
    ],
    correct: [2],
    explanation:
      "MCP separates protocol errors, such as an unknown tool or a malformed request, from tool execution errors such as an API failure. Execution errors belong in the tool result with isError set to true, so the model sees the cause and can react. A protocol error may never reach the model, an empty diff looks like a pull request without changes, and a success result without the flag hides the failure in plain text.",
    optionExplanations: [
      "The spec lists API failures under tool execution errors; protocol errors are less likely to lead to recovery, and clients may not pass them on.",
      "An empty diff reads as a successful call on a pull request with no changes, so the review would pass silently.",
      "An execution error in the result, flagged with isError, is the channel the model is meant to see and act on.",
      "Without the isError flag the result looks like a successful call, so the failure is easy to miss or misread.",
    ],
    source: examGuideSource(
      "2.2",
      "The MCP isError flag pattern for communicating tool failures back to the agent",
    ),
    docs: [
      {
        label: "MCP specification: Tools",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md",
        quote:
          "Clients SHOULD provide tool execution errors to language models to enable self-correction.",
      },
    ],
  },
  {
    id: "core-d2-033",
    domain: "D2",
    objectives: [],
    scenario: "s2",
    question:
      'Your team\'s deployment MCP server, used in Claude Code, returns errors as {"message": "..."} with a clear human-readable text. Session logs show two problems: Claude repeats calls that failed because a config key is not allowed, unchanged, up to six times; and it gives up at once when a deployment lock is briefly held by another job, although a second attempt a few seconds later would succeed. Which two fields should the server add to its errors? (Select 2)',
    options: [
      "A stack_trace field with the server's full exception trace, so that Claude can see exactly where in the server code the request failed.",
      "An errorCategory field such as transient, validation or permission, so that Claude knows whether to fix its input or wait and try again.",
      "A retry_after_seconds field set to 5 on every error, so that Claude always waits briefly before it calls the deployment tool again.",
      "An isRetryable boolean, so that Claude can tell at once whether repeating the same call could succeed or will fail in the same way again.",
      "A support_contact field naming the team that owns the server, so that Claude can tell the developer whom to ask when a call fails.",
    ],
    correct: [1, 3],
    explanation:
      "The message already explains the error to a human, but Claude needs metadata to choose a recovery. A category says what kind of problem it is: an invalid config key calls for different input, a held lock is transient. A retryable flag says whether the same call can succeed later. Together they stop the pointless repeats and allow the useful retry. A wait time on every error would encourage retries of validation errors too.",
    optionExplanations: [
      "A stack trace exposes server internals and does not tell Claude whether or how to recover.",
      "The category tells Claude whether to change its input, as for the config key, or to wait, as for the lock.",
      "A wait time is useful for transient errors, but on every error it suggests that the invalid config key is worth retrying too.",
      "The flag tells Claude whether a repeat can succeed, which stops the six unchanged attempts and allows the retry on the lock.",
      "A contact helps a person follow up, but it tells Claude neither whether to retry nor whether to change its input.",
    ],
    source: examGuideSource(
      "2.2",
      "Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions",
    ),
    docs: [
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote: "This gives Claude the context it needs to recover or adapt without guessing.",
      },
    ],
  },
  {
    id: "core-d2-034",
    domain: "D2",
    objectives: [],
    scenario: "s5",
    question:
      'Your CI review agent posts its findings through an MCP tool post_review_comment. In exactly 3 of your 40 repositories, all owned by the security team, the review reads the pull request without trouble, but the tool returns "Request failed" and the server log shows HTTP 403. The agent then retries six times and fails the job, which blocks merges there. The security team will not grant the bot more access. The pipeline can show findings in the job summary instead. What should the tool return in these repositories?',
    options: [
      "An error marked as a permission problem and not retryable, with a short reason, so that the agent stops and puts its findings in the job summary.",
      "An error marked as transient and retryable with a longer backoff, so that the agent waits until the permission problem has been resolved.",
      "A successful result without posting anything, so that the job passes in these repositories and no longer blocks the merges.",
      "The original message, while the pipeline skips the review job for these three repositories, so that no failed calls happen there.",
    ],
    correct: [0],
    explanation:
      "A permission error will not go away by retrying, and the agent can only choose another path if it knows that this is the cause. Marking the error as a permission problem that is not retryable, with a reason, lets the agent stop at once and use the job summary the pipeline offers. Treating it as transient repeats the wasted attempts, a fake success hides that the findings were never posted, and skipping the job loses the review.",
    optionExplanations: [
      "A clear category and a not-retryable flag tell the agent that only a different path will work, and the job summary is available.",
      "The token's rights will not change during the job, so waiting longer only delays the same failure.",
      "Reporting success for a comment that was never posted hides the problem, and the findings are lost.",
      "This stops the failed calls, but the security team's repositories then get no review at all, although the summary would work.",
    ],
    source: examGuideSource(
      "2.2",
      "The distinction between transient errors (timeouts, service unavailability), validation errors (invalid input), business errors (policy violations), and permission errors",
    ),
    docs: [
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          'Write instructive error messages. Instead of generic errors such as "failed", include what went wrong and what Claude should try next',
      },
    ],
  },
  {
    id: "core-d2-035",
    domain: "D2",
    objectives: ["O37"],
    scenario: "s1",
    question:
      'Your support chat agent looks up orders, then answers customers in text. To stop answers without lookups, a colleague proposes tool_choice "any". What is the main problem?',
    options: [
      "It always calls the first tool in the list.",
      "No response could be a plain text answer.",
      "It disables parallel calls to several tools.",
      "It only works when one tool is defined.",
    ],
    correct: [1],
    explanation:
      'With tool_choice "any", every response must call one of the provided tools, and responding without a tool is not allowed. A chat agent that must end its turn with a text answer to the customer could then never deliver that answer. "any" lets the model choose which tool to call, so it does not pick the first one, and it is meant for setups with several tools.',
    optionExplanations: [
      '"any" leaves the choice of tool to the model; forcing one named tool is a different setting.',
      "Every response must contain a tool call, so the agent could never send its final text answer.",
      'This is not what "any" does; it controls whether a tool must be called, not how many.',
      '"any" is designed for a choice among several tools; with one tool, you would force it by name.',
    ],
    source: examGuideSource(
      "2.3",
      'tool_choice configuration options: "auto", "any", and forced tool selection',
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "tells Claude that it must use one of the provided tools, but doesn't force a particular tool.",
      },
    ],
  },
  {
    id: "core-d2-036",
    domain: "D2",
    objectives: ["O37"],
    scenario: "s6",
    question:
      'Your extraction pipeline must first call classify_document, then exactly one of extract_invoice, extract_receipt or extract_contract, and never answer in plain text. The loop currently sends tool_choice {"type": "tool", "name": "classify_document"} with every request. Traces now show classify_document called again and again until the turn limit, with no extraction. The model supports forced tool use. Which two settings meet the requirements? (Select 2)',
    options: [
      "Force classify_document with tool_choice on the first request only, so that every document starts with a classification.",
      'Set tool_choice to "any" on the first request as well, so that the model has to begin each document with a tool call.',
      "Force extract_invoice with tool_choice on the follow-up requests, since invoices make up the largest share of the documents.",
      'Set tool_choice to "any" on the follow-up requests, so that the model must call a tool but chooses the extractor that fits.',
      'Use "auto" on all requests and add a system prompt rule that the model must classify first and then always call one extractor.',
    ],
    correct: [0, 3],
    explanation:
      'Forcing a named tool on every request means the model can never call anything else, which explains the loop. The fix is to force classify_document only on the first request and switch the follow-up requests to "any", which still rules out a text answer but lets the model pick the extractor that matches the classification. "any" on the first request does not guarantee that classification comes first, and forcing one extractor breaks receipts and contracts.',
    optionExplanations: [
      "Forcing the named tool once guarantees the first step without locking every later request to it.",
      '"any" lets the model start with an extractor, so classification first would no longer be guaranteed.',
      "Forcing one extractor sends receipts and contracts through the invoice schema; the right extractor depends on the document.",
      '"any" keeps the no-text guarantee for the remaining steps while the model picks the extractor.',
      "A prompt rule is followed most of the time, not always, so neither the order nor the no-text requirement is guaranteed.",
    ],
    source: examGuideSource(
      "2.3",
      "Using tool_choice forced selection to ensure a specific tool is called first (e.g., forcing extract_metadata before enrichment tools), then processing subsequent steps in follow-up turns",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote: "forces Claude to always use a particular tool.",
      },
    ],
  },
  {
    id: "core-d2-037",
    domain: "D2",
    objectives: ["O33"],
    scenario: "s2",
    question:
      "Your team added a docs-writer subagent in .claude/agents/ whose frontmatter sets only name and description. It should read code and update Markdown files. Over two weeks it ran npm install twice, switched Git branches once and ran a database migration script. Developers use Bash heavily in their main sessions and want the subagent to keep editing docs. Which change prevents this most reliably?",
    options: [
      "Rewrite the subagent's description so that Claude delegates only documentation tasks to it and keeps coding tasks in the main session.",
      "Add a paragraph to the subagent's prompt that forbids shell commands and source-code edits and limits it to Markdown files.",
      "Add a PreToolUse hook to the project settings that blocks every Bash call, so that no agent in the project can run shell commands.",
      "Add a tools field to its frontmatter that lists only the tools it needs, such as Read, Grep, Glob and Edit, leaving out Bash.",
    ],
    correct: [3],
    explanation:
      "A subagent without a tools field inherits every tool available to subagents, which is how a docs writer came to run npm install and switch branches. Listing only the tools its role needs removes Bash from the subagent while the main sessions keep it. A prompt rule is a request the model may not follow, a description controls when Claude delegates rather than what the subagent can do, and a project-wide hook would take Bash away from the developers as well.",
    optionExplanations: [
      "The description decides which tasks go to the subagent, not which tools it can use once it runs.",
      "A prompt instruction makes the misuse less likely, but the tools stay available and can still be called.",
      "A project-wide block would also stop the developers' own Bash use, which the stem says must stay.",
      "An explicit tool list removes Bash from this subagent only and is enforced by Claude Code, not requested in a prompt.",
    ],
    source: examGuideSource(
      "2.3",
      "Why agents with tools outside their specialization tend to misuse them",
    ),
    docs: [
      {
        label: "Claude Code docs: Subagents",
        url: "https://code.claude.com/docs/en/sub-agents.md",
        quote: "Inherits every tool available to subagents if omitted.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "Now it's a reviewer that can't edit anything, and that limit is enforced by Claude Code rather than requested in a prompt.",
      },
    ],
  },
  {
    id: "core-d2-038",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s2",
    question:
      "A developer asks Claude Code to raise one retry limit in a 2,400-line settings module. The change is a single line, but the resulting diff shows the whole file rewritten: comments are gone, quote styles changed, and two rarely used functions near the end are missing. Code review now takes longer than the change itself. The line to change appears only once in the file. How should Claude make changes like this?",
    options: [
      "Read the whole file first, change the line in its copy, and write the complete content back, so that nothing else can be lost.",
      "Use Edit with the unique line as the text to replace, so that only that line changes and the rest of the file stays as it is.",
      "Keep using Write, but add an instruction to the prompt that Claude must preserve every comment and all formatting exactly.",
      "Split the settings module into smaller files first, so that each later rewrite with Write affects only a few hundred lines.",
    ],
    correct: [1],
    explanation:
      "Write creates or overwrites a whole file, so using it for a one-line change risks exactly what the diff shows: lost and reformatted content. Edit is meant for targeted changes and replaces only the matched text; since the line is unique, it applies cleanly. Read followed by Write is the fallback when Edit cannot find a unique match, which is not the case here, and it still rewrites the entire file.",
    optionExplanations: [
      "Read plus Write is the fallback for a non-unique match; here the line is unique, and a full rewrite still risks the same losses.",
      "Edit changes only the matched text, which suits a single unique line and keeps the rest of the file untouched.",
      "The instruction asks for care, but Write still replaces the whole file, so any slip in the rewritten content is lost again.",
      "Splitting the module is a large refactor that treats the symptom; the cause is using a full overwrite for a small change.",
    ],
    source: examGuideSource(
      "2.5",
      "Read/Write for full file operations; Edit for targeted modifications using unique text matching",
    ),
    docs: [
      {
        label: "Claude Code docs: Hooks reference",
        url: "https://code.claude.com/docs/en/hooks.md",
        quote: "Creates or overwrites a file.",
      },
    ],
  },
  {
    id: "core-d2-039",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s5",
    question:
      "Before deleting the module legacy/payments, the CI agent must list every file named *.payments.test.ts and find every file that imports from legacy/payments. Which two tool uses fit? (Select 2)",
    options: [
      "Glob with **/*.payments.test.ts for the test files.",
      "Grep for the word payments to find the test files.",
      "Glob with **/legacy/payments/** to find the importers.",
      "Grep for imports from legacy/payments to find the importers.",
      "Read every file under src/ to find both groups.",
    ],
    correct: [0, 3],
    explanation:
      "The two tasks need different tools. Finding files by a naming pattern is a path match, which is what Glob does. Finding the files that import a module is a search of file contents, which is what Grep does. Searching contents for payments returns every file that mentions the word, a path pattern on the module folder returns the module's own files rather than its importers, and reading everything wastes context.",
    optionExplanations: [
      "A path pattern finds every test file with that name, in any directory.",
      "A content search returns every file that mentions payments, not the files with that name pattern.",
      "This pattern lists the module's own files, not the files elsewhere that import it.",
      "Imports are file content, so a content search finds every importer.",
      "Reading every file finds both groups only at a large cost in context and time.",
    ],
    source: examGuideSource("2.5", "Selecting Glob for finding files matching naming patterns"),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote: "Find files by pattern, search content with regex",
      },
    ],
  },
  {
    id: "core-d2-040",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s2",
    question:
      'Claude Code must change the timeout of the "orders" job in a 6,000-line pipeline file. Edit fails with "Found 4 matches of the string to replace": four jobs contain the identical line "timeout: 30". Each job starts with a unique name line two lines above its timeout, and orders is the third job. The session has used most of its context, so loading the whole file would crowd out the task. What should Claude do next?',
    options: [
      "Read the whole file, change the timeout in the orders block of that copy, and write the complete updated content back with Write.",
      "Use Write to add a unique comment above the orders timeout first, and then call Edit on the timeout line just below that comment.",
      "Repeat Edit with a text to replace that also includes the orders job's name line and the lines up to the timeout, so that it matches once.",
      "Ask the developer to make the change by hand, since Edit cannot change a file in which the line to replace occurs more than once.",
    ],
    correct: [2],
    explanation:
      "Edit replaces text that matches exactly once, so the fix is to make the match unique. The job's name line sits just two lines above the timeout, so including it in the text to replace gives a unique match without loading the file. Read followed by Write is the fallback when no unique anchor is available, but here it would pull 6,000 lines into an almost full context. Write with only a comment would replace the whole file.",
    optionExplanations: [
      "Read plus Write is the fallback for matches that cannot be made unique; here it would load the whole file into a context that has little room left.",
      "Write replaces the entire file with the content it is given, so writing a comment would wipe out the pipeline definition.",
      "A slightly longer text to replace that includes the unique name line makes the match unique and changes only the orders timeout.",
      "Edit only needs the text to be unique; a longer text to replace makes it so, and the task does not need to go back to the developer.",
    ],
    source: examGuideSource("2.5", "Edit for targeted modifications using unique text matching"),
    docs: [
      {
        label: "Claude Code docs: Hooks reference",
        url: "https://code.claude.com/docs/en/hooks.md",
        quote: "Replaces a string in an existing file.",
      },
    ],
  },
  {
    id: "core-d2-041",
    domain: "D2",
    objectives: ["O17"],
    scenario: "s5",
    question:
      "Your CI review agent checks pull requests that change 3 to 6 files of 150 to 400 lines each. Traces show it makes 25 to 40 Grep calls with a few context lines on those same changed files, rebuilding them piece by piece, and its comments often miss that a changed function is still called elsewhere with the old argument order. Which two changes to its approach address both problems? (Select 2)",
    options: [
      "Read each changed file in full once, so that the agent sees the complete code of the change in a single step.",
      "Raise the number of context lines in each Grep call to 200, so that every match shows most of the surrounding file.",
      "Grep the rest of the codebase for the names of changed functions, so that callers outside the diff are found.",
      "Glob every file in the directories the pull request touches and read them all before the review begins.",
      "Write each Grep result to a scratch file first, so that the agent can look up earlier matches without searching again.",
    ],
    correct: [0, 2],
    explanation:
      "Each tool has its place: Read loads a whole file, and a handful of mid-sized changed files are best read in full rather than rebuilt from fragments. Grep is for finding content across the codebase, such as every caller of a changed function, which is the gap behind the missed call sites. Wider context lines are still piecemeal reading, reading whole directories wastes context on unrelated files, and scratch files only store the same fragments.",
    optionExplanations: [
      "A single full read replaces dozens of fragmentary searches on files the agent needs completely anyway.",
      "More context lines still rebuild the files from overlapping pieces, and callers outside the diff are still not found.",
      "Searching for the changed names across the codebase finds the callers that the reviews currently miss.",
      "Reading whole directories fills the context with files unrelated to the change, and callers elsewhere stay unchecked.",
      "Saving fragments reduces repeat searches but keeps the piecemeal reading and does nothing about the missed callers.",
    ],
    source: examGuideSource(
      "2.5",
      "Selecting Grep for searching code content across a codebase (e.g., finding all callers of a function, locating error messages)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote: "Find files by pattern, search content with regex",
      },
    ],
  },
  {
    id: "core-d2-042",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s2",
    question:
      "A developer asks Claude Code to rename the function calc_shipping to calculate_shipping_cost everywhere. Claude used Glob for files with shipping in their names, updated the 3 files it found, and reported success. The test run then fails with 9 import errors in modules such as checkout/totals.py and api/quotes.py. The codebase also has a separate function calc_shipping_zone that must not change. How should Claude find what to update?",
    options: [
      "Glob again with a broader pattern such as **/*ship*, so that files with related names are included in the rename as well.",
      "Read every Python file in the repository, so that each use of the function is seen in context before anything is changed.",
      "Grep the code for calc_shipping as a whole word, then update each matching file, so that only real uses of the function change.",
      "Run a sed command through Bash that replaces calc_shipping with the new name in every Python file of the repository.",
    ],
    correct: [2],
    explanation:
      "Finding every caller of a function is a search of file contents, not of file names, which is why Glob missed the importing modules. Grep for the name as a whole word lists every file that uses it and leaves calc_shipping_zone out. A broader name pattern still depends on file names, reading every file wastes context and time, and a blind text replacement would also rename calc_shipping_zone, because the old name is part of it.",
    optionExplanations: [
      "File names still decide what is found, and modules like checkout/totals.py would still be missed.",
      "This finds the uses eventually but spends far more context and time than a targeted content search.",
      "A whole-word content search finds every real use, including the imports, and skips calc_shipping_zone.",
      "A plain text replacement also matches the start of calc_shipping_zone and renames a function that must stay.",
    ],
    source: examGuideSource(
      "2.5",
      "Grep for content search (searching file contents for patterns like function names, error messages, or import statements)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote: "Find files by pattern, search content with regex",
      },
    ],
  },
  {
    id: "core-d2-043",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s2",
    question:
      "Your team shares a metrics MCP server through the repository. Most developers use the team's staging endpoint, but four of them run their own instance locally and need to point Claude Code at it. Each developer has a personal API token. The requirements are one entry in the committed .mcp.json, no secrets in Git, and no developer maintaining a separate copy of the server entry. Which two approaches meet all of these requirements? (Select 2)",
    options: [
      "Set the url to the staging endpoint, and have the four developers add a local-scoped server with the same name, which takes precedence over .mcp.json.",
      "Set the url to ${METRICS_URL:-https://metrics-staging.internal/mcp}, so that the four developers set one variable and everyone else gets the staging default.",
      "Set the Authorization header to a ${METRICS_TOKEN:-...} reference whose default is the team's shared token, so that new joiners can start without any setup.",
      "Write each token directly into the Authorization header and add .mcp.json to .gitignore, so that no token ever leaves a developer's own machine.",
      "Set the Authorization header to Bearer ${METRICS_TOKEN}, so that each developer's own token is read from their environment when the server starts.",
    ],
    correct: [1, 4],
    explanation:
      "Environment variable expansion lets one committed .mcp.json stay identical for everyone while values differ per machine. A ${VAR:-default} reference gives most developers the staging endpoint and lets the four with local instances switch by setting one variable, and ${METRICS_TOKEN} keeps every personal token out of Git. A same-named local server would also take precedence, but it replaces the whole entry, which is the separate copy the team wants to avoid.",
    optionExplanations: [
      "A local-scoped entry does win over .mcp.json, but it replaces the whole entry, so the four developers would each maintain a copy, which the requirements exclude.",
      "The default covers everyone on staging, and the four developers only set METRICS_URL; the committed entry stays the same for the whole team.",
      "The default value is written into the committed file, so the shared token would end up in Git, which the requirements forbid.",
      "An ignored file is no longer committed, so the team loses the single shared entry that the requirements ask for.",
      "Each developer's token comes from their own environment, so the committed file holds only the variable name and no secret.",
    ],
    source: examGuideSource(
      "2.4",
      "Configuring shared MCP servers in project-scoped .mcp.json with environment variable expansion for authentication tokens",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Claude Code supports environment variable expansion in .mcp.json files, allowing teams to share configurations while maintaining flexibility for machine-specific paths and sensitive values like API keys.",
      },
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "${VAR:-default}: expands to the value of VAR if VAR is set, or to default if it is unset",
      },
    ],
  },
  {
    id: "core-d2-044",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s1",
    question:
      "Your support agent, built with the Agent SDK, uses your order MCP server. Yesterday you added the shipping carrier's MCP server to the agent's mcpServers. The init message now lists mcp__carrier__track_shipment and mcp__carrier__create_return_label next to the order tools, and the agent runs with permissionMode \"acceptEdits\". In every delivery conversation since, the logs show track_shipment calls that are denied, and the agent tells customers it cannot track shipments. What is the best fix?",
    options: [
      "Move the carrier tools into a separate shipping agent behind a coordinator, so that each agent works with the tools of a single MCP server.",
      'Switch the agent to permissionMode "bypassPermissions", so that the carrier tools and every other tool run without any approval step.',
      "Rewrite the carrier tool descriptions, so that the agent recognizes track_shipment as the right tool for questions about deliveries.",
      "Add mcp__carrier__* to allowedTools, so that the agent may call the carrier tools that it already sees next to the order tools.",
    ],
    correct: [3],
    explanation:
      "The init message shows that both servers connected and that their tools are offered together, so connection and tool selection work. The calls are denied because MCP tools need an allow rule, and acceptEdits approves file edits and filesystem commands, not MCP tools. An allowedTools entry for the carrier's tools fixes exactly that. bypassPermissions would also let the calls through, but it removes approval for every tool, which is far more than the problem requires.",
    optionExplanations: [
      "One agent can use the tools of several MCP servers at the same time; the init message already lists both sets, so splitting adds an agent for nothing.",
      "The calls would go through, but every tool would run without approval, which over-provisions the agent to fix one missing rule.",
      "The agent already picks track_shipment for delivery questions; the calls fail at the permission step, not at tool selection.",
      "MCP tools need explicit permission; the allow rule lets the agent call the carrier tools it already sees.",
    ],
    source: examGuideSource(
      "2.4",
      "That tools from all configured MCP servers are discovered at connection time and available simultaneously to the agent",
    ),
    docs: [
      {
        label: "Agent SDK docs: MCP",
        url: "https://code.claude.com/docs/en/agent-sdk/mcp.md",
        quote:
          "MCP tools require explicit permission before Claude can use them. Without permission, Claude will see that tools are available but won't be able to call them.",
      },
    ],
  },
  {
    id: "core-d2-045",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s4",
    question:
      "You want your personal note-taking MCP server in every repository you work on, but never shown to teammates. How should you add it?",
    options: [
      "With claude mcp add and no scope flag, which keeps it private to you.",
      "With claude mcp add --scope user, which keeps it private to you.",
      "With claude mcp add --scope project in each of your repositories.",
      "As an mcpServers entry in each repository's .claude/settings.local.json.",
    ],
    correct: [1],
    explanation:
      "User scope stores the server in your own ~/.claude.json and loads it in every project on your machine, while nobody else sees it. The default local scope is also private and also lives in ~/.claude.json, but it loads only in the project where you added it. Project scope writes the shared .mcp.json, and .claude/settings.local.json holds general local settings, not MCP servers.",
    optionExplanations: [
      "The default is local scope: private, but loaded only in the project where you ran the command, so other repositories would not have the server.",
      "User scope is private to you and loads in all your projects, which matches both requirements.",
      "Project scope writes the server into .mcp.json, which is meant to be committed and shared with the team.",
      "Despite the name, MCP local scope is stored in ~/.claude.json; .claude/settings.local.json is the file for general local settings.",
    ],
    source: examGuideSource(
      "2.4",
      "Configuring personal/experimental MCP servers in user-scoped ~/.claude.json",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "User-scoped servers are stored in ~/.claude.json and provide cross-project accessibility, making them available across all projects on your machine while remaining private to your user account.",
      },
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "Local scope is the default. A local-scoped server loads only in the project where you added it and stays private to you.",
      },
    ],
  },
  {
    id: "core-d2-046",
    domain: "D2",
    objectives: ["O35"],
    scenario: "s2",
    question:
      "Last week your team moved its Jira MCP server to a new endpoint and updated the entry named jira in the committed .mcp.json. The project's .claude/settings.json pre-approves the mcp__jira tools. Everyone now gets data from the new instance except one developer, who set up Jira on their own machine months before the team shared it. They pulled the latest commit and restarted Claude Code, but claude mcp get jira still shows the old URL. What is the best fix?",
    options: [
      "Have the developer run claude mcp reset-project-choices and approve the project's servers again, so that the updated .mcp.json entry is loaded.",
      "Rename the server in .mcp.json to jira-v2, so that it no longer collides with any other entry and every developer loads it under the new name.",
      "Have the developer remove their own older entry with claude mcp remove jira --scope local, so that the definition from .mcp.json applies again.",
      "Point the url in .mcp.json at a ${JIRA_URL:-...} reference with the new endpoint as the default, and ask that developer to set JIRA_URL as well.",
    ],
    correct: [2],
    explanation:
      "When one server name is defined in several scopes, Claude Code connects once and uses the whole entry from the scope with the highest precedence, and a local entry ranks above the project's .mcp.json. The developer's old personal entry therefore hides the team's update. Removing it lets the shared definition apply. Renaming the team's server would also avoid the clash, but it changes the configuration for everyone and breaks the pre-approved mcp__jira tool names.",
    optionExplanations: [
      "Approval is not the problem: the project server is shadowed by a local entry with the same name, and that entry still wins after approving again.",
      "This sidesteps the clash, but it changes the shared configuration for one machine and breaks the pre-approved mcp__jira permission rules.",
      "The local entry outranks .mcp.json; once it is removed, the developer gets the team's updated definition like everyone else.",
      "The developer's local entry is used in full instead of the project entry, so a variable in .mcp.json never takes effect on that machine.",
    ],
    source: examGuideSource(
      "2.4",
      "MCP server scoping: project-level (.mcp.json) for shared team tooling vs user-level (~/.claude.json) for personal/experimental servers",
    ),
    docs: [
      {
        label: "Claude Code docs: MCP",
        url: "https://code.claude.com/docs/en/mcp.md",
        quote:
          "When the same server is defined in more than one place, Claude Code connects to it once, using the definition from the highest-precedence source. The entire server entry from that source is used; fields are not merged across scopes.",
      },
    ],
  },
  {
    id: "core-d2-047",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s3",
    question:
      'Your research coordinator used to misroute 30% of requests between inspect_corpus_file, which works on files already in the corpus, and search_web. Three other agents call inspect_corpus_file by name. You rewrote both descriptions with input formats, example requests and boundaries, and misrouting fell to 12%. Almost every remaining error is a request containing the word "paper", such as "find recent papers on battery recycling", which goes to inspect_corpus_file with an invented document ID. What is the best next step?',
    options: [
      "Have inspect_corpus_file reject unknown document IDs with an error that tells the coordinator to use search_web for new material instead.",
      "Rename inspect_corpus_file to read_stored_corpus_file, so that the tool name stresses even more that it only works on stored files.",
      "Extend both descriptions with a list of trigger words for each tool, such as paper, article and study, and which of the two tools each word belongs to.",
      "Look for wording in the coordinator's instructions that links papers to document analysis, and rephrase it so it no longer steers toward one tool.",
    ],
    correct: [3],
    explanation:
      "The new descriptions fixed most errors, and what remains depends on a single word, which points to wording outside the descriptions. An instruction in the system prompt that ties papers to analysis can pull such requests toward inspect_corpus_file however well the tools are described. Rejecting unknown IDs only recovers after a wasted call, renaming would break the three agents that call the tool by name, and trigger words work on the part that already works.",
    optionExplanations: [
      "This catches the mistake after a wasted call and an invented ID; the cause of the misrouting stays in place.",
      "Three other agents call the tool by name, and a new name does not counter an instruction that pulls one word toward this tool.",
      "Keyword lists make routing depend on words rather than intent and do not remove whatever is pulling paper requests toward analysis.",
      "Errors that cluster around one word after a description rewrite point to the system prompt, whose wording can override good descriptions.",
    ],
    source: examGuideSource(
      "2.1",
      "Reviewing system prompts for keyword-sensitive instructions that might override well-written tool descriptions",
    ),
    docs: [
      {
        label: "Claude API docs: Tool use overview",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview.md",
        quote: "This boundary is steerable through your system prompt.",
      },
    ],
  },
  {
    id: "core-d2-048",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s6",
    question:
      'Your invoice extraction agent calls lookup_vendor(name), described as "Finds a vendor by name." It returns up to five candidates ranked by name similarity, each with a tax_id and a country. In 6% of invoices the agent took the first candidate, and reviewers found the wrong vendor in most of these, usually a sister company with a similar name. Invoices show the vendor\'s tax ID in 97% of cases. Two other agents also use the tool. What is the most effective fix?',
    options: [
      "Describe that several candidates can come back, ranked only by name similarity, and that the one whose tax_id matches the invoice is the right one.",
      "Change the tool to return only the highest-ranked candidate, so that the agent no longer has to choose between several vendors with similar names.",
      "Have the tool merge candidates that share a parent company into one result, so that sister companies no longer show up as separate vendors.",
      "Add a check after extraction that compares each vendor's country with the invoice address and runs the invoice again whenever the two differ.",
    ],
    correct: [0],
    explanation:
      "The tool behaves sensibly, but its description hides the edge case: several close matches come back, ranked by name alone. Describing that output and how to choose, by the tax ID that nearly every invoice shows, fixes the decision where it is made, and because the description travels with the tool, the other two agents benefit as well. Returning only the top candidate makes things worse, since it was wrong in most failures.",
    optionExplanations: [
      "The description explains the multi-candidate output and the deciding field, which fixes the choice for every agent that uses the tool.",
      "The top-ranked candidate was the wrong one in most failures, so returning only that candidate would lock in the mistake.",
      "Sister companies are separate vendors with their own tax IDs; merging them would book invoices to the wrong legal entity.",
      "Sister companies often share a country, and the check only detects some errors after extraction instead of preventing them.",
    ],
    source: examGuideSource(
      "2.1",
      "The importance of including input formats, example queries, edge cases, and boundary explanations in tool descriptions",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "A detailed plain text description of what the tool does, when it should be used, and how it behaves.",
      },
    ],
  },
  {
    id: "core-d2-049",
    domain: "D2",
    objectives: ["O36"],
    scenario: "s5",
    question:
      'Your CI agent uses two MCP tools: review_code ("Reviews code changes.") returns findings on a pull request\'s diff, and review_changes ("Reviews the changes.") submits an approval on the pull request. Team policy has the agent approve dependency bumps once all checks pass. In 9 of 200 runs it approved feature pull requests when it meant to analyze them, and twice it analyzed a dependency bump without approving it. Which two changes address this most directly? (Select 2)',
    options: [
      "Remove review_changes from the CI agent, so that it can no longer approve any pull request by mistake while it is analyzing a diff.",
      "Rename review_changes to approve_pull_request, so that the name itself says the tool submits an approval rather than producing a review.",
      "Add a rule to the system prompt that the agent must always call review_code before review_changes on every pull request it handles.",
      "Rewrite both descriptions: one returns findings and changes nothing, the other submits an approval and is used only after all checks pass.",
      "Add a PostToolUse hook that withdraws an approval whenever the checks of that pull request have not passed yet at the time of the call.",
    ],
    correct: [1, 3],
    explanation:
      "Two tools with near-identical names and descriptions invite misrouting in both directions, and here one of them changes the pull request. Renaming the approval tool and describing what each tool does, and when to use it, removes the overlap at its source. Removing the tool would break the policy for dependency bumps, an ordering rule does not tell the agent which tool approves, and a hook that undoes approvals acts after the wrong call.",
    optionExplanations: [
      "Team policy requires the agent to approve dependency bumps, so it still needs a tool that submits approvals.",
      "A name that states the action separates approving from analyzing and makes accidental approvals much less likely.",
      "An order of calls does not explain what either tool does, so the agent can still pick the wrong one for its intent.",
      "Descriptions that state the effect and the condition for each tool give the agent a clear basis for choosing.",
      "The hook reacts after an approval was already submitted and does nothing about analyses that should have been approvals.",
    ],
    source: examGuideSource(
      "2.1",
      "Renaming tools and updating descriptions to eliminate functional overlap",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote: "When it should be used (and when it shouldn't)",
      },
    ],
  },
  {
    id: "core-d2-050",
    domain: "D2",
    objectives: ["O33"],
    scenario: "s1",
    question:
      'To let it "answer anything", your support agent now has 14 tools: its 4 support tools, 4 marketing campaign tools, 3 HR tools and 3 inventory tools: check_stock, which only reads, plus adjust_stock and transfer_stock. Since then, wrong tool calls have risen from 2% to 11%, and twice the agent adjusted a stock count while handling a return. About 30% of customers ask whether an item is in stock. The team will not add agents or hops that add latency. Which two changes best fit the agent\'s role? (Select 2)',
    options: [
      "Keep all 14 tools and rewrite every description to say which kinds of customer request each tool is meant for and which it is not.",
      "Keep all three inventory tools, since stock questions are frequent, and add a rule to the prompt that stock counts must never be changed.",
      "Remove the marketing and HR tools from the support agent, since no support task needs them and each one adds to the choices it must make.",
      "Move the 10 non-support tools into a helper agent that the support agent can call whenever a request goes beyond customer support.",
      "Of the inventory tools, give the support agent only check_stock, because customers often need it and it cannot change any data.",
    ],
    correct: [2, 4],
    explanation:
      "Every extra tool is one more option to weigh, so selection gets worse as unrelated tools pile up, and tools from another role invite misuse such as changing stock counts during a return. The support agent should keep its own tools plus one narrow cross-role tool for a frequent need: the read-only check_stock. A helper agent adds the hop the team rules out, keeps capabilities the support role never needs within reach, and a prompt rule leaves the write tools available.",
    optionExplanations: [
      "Better descriptions help a little, but the agent still has to choose among 14 tools, most of which its role never needs.",
      "Stock questions only need a lookup; keeping the write tools and relying on a prompt rule leaves the misuse possible.",
      "Marketing and HR tools serve no support task, and removing them cuts the choices that drive the wrong calls.",
      "A helper agent adds the hop the team rules out and keeps marketing, HR and stock-changing capabilities reachable from customer conversations.",
      "A read-only lookup covers the frequent stock question without giving the agent any way to change stock counts.",
    ],
    source: examGuideSource(
      "2.3",
      "Scoped tool access: giving agents only the tools needed for their role, with limited cross-role tools for specific high-frequency needs",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "Fewer, more capable tools reduce selection ambiguity and make your tool surface easier for Claude to navigate.",
      },
    ],
  },
  {
    id: "core-d2-051",
    domain: "D2",
    objectives: ["O33"],
    scenario: "s6",
    question:
      "Your extraction pipeline has an extraction agent and a validation agent. The validation agent checks totals against line items and vendor data, then calls post_to_erp. To keep the setup simple, both agents get the same tool set. An audit finds that 3% of records in the ERP have totals that disagree with their line items. The traces of these records show no validation step, and each run ends with a post_to_erp call. What is the most effective change?",
    options: [
      "Give each agent only the tools of its role, so that posting stays with the validation agent, which runs the total and vendor checks.",
      "Make post_to_erp check each record against the JSON schema before posting, so that malformed records are rejected whichever agent posts them.",
      "Add a rule to the extraction agent's prompt that it may call post_to_erp only after the validation agent has approved the record.",
      "Force the validation agent's first tool with tool_choice on every record, so that validation always runs before any record is posted.",
    ],
    correct: [0],
    explanation:
      "With identical tool sets, the extraction agent can post what it extracted and skip the checks that belong to validation, which is what the traces show. Giving each agent only the tools of its role restores the order by design. A prompt rule is only probabilistic, a schema check catches malformed records but not totals that disagree with their line items, and tool_choice for one agent cannot stop another agent from calling its tools.",
    optionExplanations: [
      "Without the posting tool, the extraction agent cannot post, so every record passes the validation agent's checks first.",
      "A schema checks structure and types; a total that disagrees with its line items can still be perfectly valid against the schema.",
      "A prompt rule is followed most of the time, not always, and the posting tool stays within the extraction agent's reach.",
      "tool_choice shapes the validation agent's own calls and has no effect on when the extraction agent calls post_to_erp.",
    ],
    source: examGuideSource(
      "2.3",
      "Restricting each subagent's tool set to those relevant to its role, preventing cross-specialization misuse",
    ),
  },
  {
    id: "core-d2-052",
    domain: "D2",
    objectives: [],
    scenario: "s6",
    question:
      'Your extraction agent saves each record with the MCP tool save_record. When a field fails the target system\'s checks, the tool returns isError with "Invalid record". Traces show the agent resubmitting the same record unchanged two or three times before giving up, in 8% of documents. In most of these cases a date was sent as 03/04/2026 where the system expects 2026-04-03, or a currency was given as "$". What should save_record return for such failures?',
    options: [
      "An error marked as transient and retryable, so that the agent waits a moment before it submits the same record to the target system again.",
      "A successful result that stores the record with the failing fields left empty, so that the pipeline keeps moving and a person fills them in later.",
      "A generic validation error with isRetryable set to false, so that the agent stops resubmitting the record and reports it as failed instead.",
      "An error marked as a validation problem that names each failing field and the format expected, so that the agent can correct the record.",
    ],
    correct: [3],
    explanation:
      "A validation error means the input was wrong, so the useful reaction is to fix the input, not to repeat it. Naming the field and the expected format gives the agent what it needs to correct the record and submit it once more. Marking the error as not retryable also stops the wasted resubmissions, but without the details the agent can only give up on records it could easily fix.",
    optionExplanations: [
      "The same record will fail the same check after any wait, so this keeps the wasted resubmissions the traces show.",
      "Storing incomplete records as success hides the failure and leaves gaps that someone has to find and fill later.",
      "This stops the repeats, but the agent still does not know which field is wrong or how to fix it, so fixable records fail.",
      "The failing field and the expected format let the agent correct the record instead of resubmitting it unchanged.",
    ],
    source: examGuideSource(
      "2.2",
      "The distinction between transient errors (timeouts, service unavailability), validation errors (invalid input), business errors (policy violations), and permission errors",
    ),
    docs: [
      {
        label: "MCP specification: Tools",
        url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools.md",
        quote:
          "Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters:",
      },
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote:
          'Instead of generic errors such as "failed", include what went wrong and what Claude should try next',
      },
    ],
  },
  {
    id: "core-d2-053",
    domain: "D2",
    objectives: [],
    scenario: "s5",
    question:
      'Your CI test-generation agent writes new tests and checks them with the MCP tool run_tests. The tool returns isError with "Tests failed" both when a generated test\'s assertions fail and when the test database container has not started yet, which happens in about 1 in 15 jobs. Traces show that after container failures the agent rewrites tests that were correct, often weakening their assertions until they pass. How should run_tests report these two outcomes?',
    options: [
      "Return assertion failures as a normal result listing each failing test and its message, and a container that is not up as a retryable error.",
      "Return both as errors, but add the exit code of the test runner, so that the agent can tell the two kinds of failure apart from the number.",
      'Have the tool restart the container with no limit until it is up, and keep returning assertion failures with the same "Tests failed" message as today.',
      "Return both as errors marked not retryable, so that the agent stops working on the job and a developer looks at every failed test run.",
    ],
    correct: [0],
    explanation:
      "A failing assertion is a successful run of the tool (general testing practice, by analogy to the guide's valid empty results): the tests ran and produced an answer the agent should act on, so it belongs in a normal result with the details. A container that has not started means the tests never ran, which is a temporary failure worth retrying and no evidence against the tests. Reporting both outcomes the same way is what leads the agent to fix tests that were correct.",
    optionExplanations: [
      "Test results with details let the agent fix real failures, and a retryable error for the container stops it from rewriting correct tests.",
      "An exit code leaves the agent to decode the meaning, and a valid test result is still reported as a tool failure.",
      "Restarting without a limit can hang the job, and the generic message still gives the agent no details on which assertions failed.",
      "Stopping on every failure throws away the cases the agent could fix itself and sends a developer every container hiccup.",
    ],
    source: examGuideSource(
      "2.2",
      'Why uniform error responses (generic "Operation failed") prevent the agent from making appropriate recovery decisions',
    ),
    docs: [
      {
        label: "Claude API docs: Handle tool calls",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls.md",
        quote: "is_error (optional): Set to true if the tool failed or the call was invalid.",
      },
    ],
  },
  {
    id: "core-d2-054",
    domain: "D2",
    objectives: ["O32"],
    scenario: "s4",
    question:
      "An engineer asks your agent why last night's data import failed. The job wrote one log file of 380,000 lines, and after a failure it keeps running cleanup steps that log for another 20 minutes. The agent read the file with Read, got only the first part, which shows a normal start, and reported that nothing went wrong. The engineer wants the real cause without the agent filling its context with routine log lines. How should the agent approach the log?",
    options: [
      "Read the file again page by page from the start to the end, so that no error line anywhere in the log can be missed during the analysis.",
      "Grep the log for patterns such as ERROR or Exception to find the relevant line numbers, then Read only the lines around those matches.",
      "Grep the log for ERROR with 500 lines of context around each match, so that the agent sees the full story of every error at once.",
      "Run tail -n 200 on the log through Bash, since an import that fails usually reports its cause in the final lines of its log file.",
    ],
    correct: [1],
    explanation:
      "Finding a failure in a huge log is a content search: Grep locates the error lines and their line numbers wherever they are, and Read with an offset and a limit then loads only the context around them. Paging through the whole file fills the context with routine lines, and here the last lines show only the cleanup that runs after a failure. Large context windows around every match bring the routine lines back in bulk.",
    optionExplanations: [
      "This finds the error eventually but fills the context with hundreds of thousands of routine lines, which the engineer wants to avoid.",
      "A content search pinpoints the error lines, and reading only around them keeps the context small.",
      "With 500 lines around every match, a log with many errors floods the context with routine lines again.",
      "The job keeps logging cleanup steps after a failure, so the final lines are unlikely to show what went wrong.",
    ],
    source: examGuideSource(
      "2.5",
      "Grep for content search (searching file contents for patterns like function names, error messages, or import statements)",
    ),
    docs: [
      {
        label: "Claude Code docs: Hooks reference",
        url: "https://code.claude.com/docs/en/hooks.md",
        quote: "Searches file contents with regular expressions.",
      },
      {
        label: "Claude Code docs: Hooks reference",
        url: "https://code.claude.com/docs/en/hooks.md",
        quote: "Optional line number to start reading from",
      },
    ],
  },
];
