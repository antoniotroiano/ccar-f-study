import type { TopicExtras } from "../../types";

const CHECKED = "2026-12-16";

export const LEARN_EXTRA_D2: Record<string, TopicExtras> = {
  "2.1": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A user-defined tool has a name, a description and an input schema (a JSON Schema object). Optionally you add input_examples. Claude never sees your code. It sees only these fields, and it picks a tool and fills its inputs from them. The docs call detailed descriptions by far the most important factor in tool performance.",
            "That makes the description a design surface, not documentation for humans. If two tools read almost the same, or one tool does many unrelated things, the model has to guess.",
          ],
        },
        {
          heading: "What a good description contains",
          paragraphs: [
            "The docs list what a description should explain: what the tool does, when it should be used and when it should not, what each parameter means and how it changes the behaviour, and important caveats such as what the tool does not return. They suggest at least three to four sentences per tool, more for complex tools.",
            "The docs contrast two versions of a stock price tool. The weak one says only that it gets the stock price for a ticker and gives the parameter no description. The strong one names the exchanges that are valid, the unit of the result (USD), when to use the tool, what it will not provide, and what the ticker parameter is, with an example. The difference is not length for its own sake: each added sentence removes one open question the model would otherwise have to guess.",
          ],
        },
        {
          heading: "Boundaries between tools",
          paragraphs: [
            "Overlap is the usual cause of wrong tool choice. When two descriptions could both fit a request, Claude will sometimes pick the wrong one. Fix the tools, not the symptom: give them clearly different names and purposes, and say in each description when the other one is the right choice.",
            "The docs add three design rules. First, consolidate related operations: instead of create_pr, review_pr and merge_pr, one tool with an action parameter reduces selection ambiguity. Second, use namespacing when tools span services or resources, with prefixes such as github_list_prs and slack_send_message. Third, return only high-signal information from a tool, with stable identifiers such as slugs or UUIDs, because bloated responses waste context.",
            "These rules can look like they pull in opposite directions: split a vague tool into specific ones, or merge several into one with an action parameter. Both aim at the same thing, which is no overlap and a clear contract. Ask what removes the ambiguity in the case in front of you.",
          ],
        },
        {
          heading: "When the description is not the problem",
          paragraphs: [
            "The system prompt can override a good description. The tool-use docs say that the API builds its own system prompt from your tool definitions, your tool configuration and your system prompt together. Keyword-style instructions in your own system prompt can tie a word to the wrong tool. The prompting guidance in the docs also warns that aggressive wording can make newer models trigger tools too often.",
            "So when a tool is called at the wrong time, read the system prompt for loud rules such as ALWAYS or MUST before you rewrite the tool. Tone the rule down and let the description do the work.",
          ],
        },
        {
          heading: "Inputs and errors that help the model",
          paragraphs: [
            "Describe every parameter and use enums where the values are a closed set, as in the unit parameter of the weather example. For complex or format-sensitive inputs, input_examples provide schema-validated examples, but the docs say clear descriptions come first.",
            'If a call is invalid, for example because a required parameter is missing, the docs say it usually means Claude lacked information. During development, add detail to the description. At run time you can return a tool_result with is_error true and a message such as "Missing required location parameter", and Claude can then call the tool again with the information filled in. It may call it again more than once, so the docs advise limiting how many retries your loop allows. To remove invalid calls entirely, they point to strict tool use.',
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "A short name and a one-line description, trusting the model to work it out.",
            "Two tools that overlap, patched with a rule in the system prompt.",
            "One generic tool with a vague contract that accepts anything.",
            "A tool response that returns every field it has, so the model has to dig for the one that matters.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A support agent has get_customer ("Gets customer info") and lookup_customer_account ("Looks up a customer account"). Asked to find an order, it calls get_customer first and then the other one, or the wrong one at random. The system prompt adds "ALWAYS use get_customer before anything else", and now the tool fires even for questions about shipping rules.',
            "A better design makes the contract visible. Rename the tools after what they return (for example get_customer_profile and list_customer_orders), say in each description what the other one covers and what the tool does not return, and remove the ALWAYS rule. The cause was ambiguity in the tool surface, so the fix belongs there.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "The tool results and error handling of 2.2 decide how the model reacts after a call. Tool distribution across agents (2.3) is the next step when one agent has too many tools: every definition takes context space, and giving a subagent only the tools it needs keeps its choices easier. MCP (2.4) brings tools from servers, and the same description rules apply to them.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Take a pair of overlapping tools, measure how often the model picks the right one, and improve the tool surface until the choice is reliable.",
      minutes: 40,
      outcomes: [
        "Spot overlap between two tool descriptions",
        "Rewrite descriptions with purpose, boundaries and parameter meaning",
        "Show that a loud system prompt rule can steer tool choice the wrong way",
      ],
      steps: [
        {
          action:
            "Define two tools with thin, near-identical descriptions, for example get_data and fetch_info over the same small dataset. Write eight test requests and record which tool the model calls for each, without running the tools.",
          why: "You need a baseline before you change anything.",
          expected:
            "The choices are inconsistent: the same kind of request goes to different tools.",
          hint: "Only read the first tool_use block of each response and log its name, then stop.",
        },
        {
          action:
            "Rewrite both descriptions: purpose, when to use it and when not, meaning of each parameter, what it does not return. Rename them after what they return.",
          why: "The description is the main signal for tool selection.",
          expected:
            "Run the same eight requests: the choices become consistent and match your intent.",
          hint: "Ask for each description: which request should go to the other tool, and does the text say so?",
        },
        {
          action:
            'Add a line to the system prompt such as "ALWAYS use the first tool for anything about customers" and run the eight requests again.',
          why: "System prompt wording can override a good description and cause tools to fire at the wrong time.",
          expected:
            "At least one request now goes to the wrong tool, or a tool is called when none is needed.",
          hint: "Look at requests that mention the keyword only in passing.",
        },
        {
          action:
            "Remove the loud rule. Merge the two tools into one with an action parameter, or keep two, whichever removes the ambiguity in your case, and write down why.",
          why: "Both splitting and consolidating can fix overlap. The goal is a clear contract.",
          expected:
            "The eight requests are routed correctly and your note says which change fixed which failure.",
          hint: "If you merge, the action parameter needs a closed list of values with a description for each.",
        },
        {
          action:
            "Make one tool return an error when a required parameter is missing, with is_error true and a message that names the missing parameter. Run a request that leaves it out.",
          why: "A specific error lets the model correct its own call.",
          expected: "Claude retries with the parameter filled in.",
          hint: 'Compare with a generic message such as "failed" and see how the retry changes.',
        },
      ],
    },
  },
  "2.2": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A tool call can fail in many ways, and the model only learns about it through the result you return. In the Claude API the tool_result block has an optional is_error field that you set to true when the tool execution resulted in an error. In MCP the tool result has an isError field. The Agent SDK's custom tools use the same flag. Without the flag a failure looks like strange but valid data.",
            'What you put in the content matters as much as the flag. The docs say to write instructive error messages: instead of a generic "failed", say what went wrong and what Claude should try next, for example that a rate limit was hit and when to retry. That gives the model what it needs to recover without guessing.',
          ],
        },
        {
          heading: "Two kinds of error in MCP",
          paragraphs: [
            "The MCP specification separates protocol errors from tool execution errors. Protocol errors concern the request itself: an unknown tool, a malformed request, a server error. They come back as standard JSON-RPC errors, and the spec says models are less likely to be able to fix them. Clients may pass them to the model.",
            "Tool execution errors are reported inside a normal result with isError set to true. Their examples are API failures, input validation errors (a date in the wrong format, a value out of range) and business logic errors. The spec says clients should give these to the model so it can correct itself and retry with changed parameters. Its own example message names the problem and the current date: invalid departure date, must be in the future.",
          ],
        },
        {
          heading: "Different failures, different handling",
          paragraphs: [
            "The docs do not define a list of error categories. A useful split, which the exam relies on, comes from asking what the agent should do next. A transient failure (timeout, service down, rate limit) may succeed if tried again later. A validation error needs different input. A business-rule refusal, such as a refund outside the policy window, will fail the same way again and needs an explanation, not a retry. A permission error needs another route or a person.",
            "Names such as errorCategory or isRetryable are not fields of the API or of MCP. They are a design pattern: you put them into the error content yourself, as text or structured text, so that the model, or your own code, can read them. Because they are your own convention, keep them consistent across all tools.",
            "Do not mark everything as retryable. Automatic retries help only for transient problems. For the other kinds they waste turns and can repeat a harmful action.",
          ],
        },
        {
          heading: "Empty results are not errors",
          paragraphs: [
            "A search that finds nothing has worked. It answered the question with an empty set. If you return it as an error, the agent starts recovery: it rephrases, tries other tools or tells the user something broke. The reverse mistake is worse: returning an empty list when the tool could not reach the data source. Then the agent concludes that nothing exists and states it as a fact.",
            "So keep the two cases apart in the result: an empty answer with a normal result, and an access failure with is_error and a reason.",
          ],
        },
        {
          heading: "What the SDK does for you",
          paragraphs: [
            "In the Agent SDK, a handler error does not stop the agent loop. An uncaught exception is converted into an error result that carries the raw exception message, and Claude sees that message. If you catch the error yourself and return an error result, Claude sees the message you compose, and you can add what the raw exception lacks: which request failed and what to try instead.",
            "For invalid calls, the tool-use docs say that missing parameters usually mean Claude did not have enough information. During development, improve the description. At run time you can return an error result, and Claude can call the tool again with corrections, so limit how many retries your loop allows. Strict tool use removes the problem for schema errors.",
          ],
        },
        {
          heading: "Errors across agents",
          paragraphs: [
            "In a setup with subagents, only the final message of a subagent reaches its parent, so an error that is not reported is lost. A reasonable design is that the subagent handles what it can, for example a retry after a transient failure, and passes up only what it could not fix. What it passes should include the partial results and a note of what it already tried, so the coordinator does not repeat the same attempt.",
            "The docs show this idea in a related place: when something cuts off a subagent that has already produced text, the Agent tool returns the partial output with a note that the subagent did not finish. When a subagent stops at its turn limit, the output is marked partial, so the parent knows the work is unfinished.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            'One message such as "Operation failed" for every problem.',
            "Retrying every error automatically.",
            "Returning a no-result search as an error.",
            "Returning an empty result when the source could not be reached.",
            "Swallowing a failure inside a subagent so that the coordinator never learns that part of the work is missing.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A refund tool returns "Error" with is_error true whenever it refuses. The agent cannot tell why, so it retries three times, then tries a different order number, then tells the customer the system is down. The real reason was a business rule: the order is outside the return window.',
            "A better result says so. For example: refund refused, the order is 45 days old and the limit is 30, retrying will not help, offer the customer the goodwill route. Now the agent explains the policy and escalates when the customer insists. The same tool, but the error carries the decision.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.1 shows where the error result goes in the loop. Topic 1.5 shows that hooks can also change what the model sees after a tool. Topic 5.3 covers errors that cross agent boundaries in more detail, and 5.2 covers when a failure should lead to escalation.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build two small tools that fail in different ways and compare how the agent behaves with a vague error, a typed error and an empty result.",
      minutes: 45,
      outcomes: [
        "Return failures with is_error and a message the model can act on",
        "Mark errors as retryable or not and see the effect",
        "Keep an empty result apart from an access failure",
      ],
      steps: [
        {
          action:
            'Write a lookup tool over a small dictionary of orders and a refund tool with a rule (no refund after 30 days). Make the refund tool return the text "failed" with is_error true for every refusal. Ask the agent to refund an old order and print the tool calls.',
          why: "This is the baseline with a generic error.",
          expected:
            "The agent retries or guesses, and its final message does not explain the real reason.",
          hint: "Count how many refund calls it makes and read its final answer.",
        },
        {
          action:
            "Change the refund error to a message that names the rule, the order age, the limit and says that retrying will not help. Repeat the request.",
          why: "An instructive message turns a dead end into a decision.",
          expected: "One refund call, and the final answer explains the policy.",
          hint: "Put the advice into the same text, for example: do not retry, offer the goodwill route.",
        },
        {
          action:
            "Add a flaky tool that fails on the first call with a timeout and succeeds on the second. Return a message that says the failure is transient and retrying is fine.",
          why: "A transient failure is the one kind that a retry can fix.",
          expected:
            "The agent calls the tool again and succeeds. Compare it with the refusal case, where it did not retry.",
          hint: "Use a counter in the tool to fail only once.",
        },
        {
          action:
            "Make the lookup tool return an empty list for an unknown customer as a normal result. Then simulate a broken database by returning an error result with a reason. Ask the same question in both cases.",
          why: "An empty answer and an unreachable source mean different things.",
          expected:
            "In the first case the agent says the customer was not found. In the second it says it could not check.",
          hint: "Look at whether the agent ever claims that no customer exists when the database was down.",
        },
        {
          action:
            "Wrap the flaky tool in a subagent. Let the subagent retry once on its own and, if it still fails, return a final message with the partial result and what it tried. Run it with the tool set to always fail.",
          why: "A subagent should fix what it can and pass up the rest with context.",
          expected:
            "The coordinator receives one message that names the failure, the partial result and the attempt, and does not repeat the same call blindly.",
          hint: "Ask the subagent prompt for three fields: what worked, what failed, what was tried.",
        },
      ],
    },
  },
  "2.3": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Two separate levers decide how an agent uses tools. The first is which tools it has at all. The second is tool_choice, a request parameter that controls whether and which tool the model must call. The first shapes judgement, the second forces behaviour for one request.",
          ],
        },
        {
          heading: "Fewer, better-fitted tools",
          paragraphs: [
            "The tool-use docs say that fewer, more capable tools reduce selection ambiguity, and recommend grouping related operations into one tool with an action parameter. They also recommend namespacing when tools span services. When you have 10 or more tools, or the baseline context use becomes noticeable, they suggest tool search, which keeps definitions out of the context until Claude asks for them. It trades one extra lookup turn for much less baseline context.",
            "Each tool definition costs context, and each added tool is one more option the model might misjudge. Treat the toolset as part of the prompt: remove tools that the task does not need.",
          ],
        },
        {
          heading: "Giving each agent its own tools",
          paragraphs: [
            "In a multi-agent system, tools belong to roles. The subagent docs list the benefit directly: tool restrictions reduce the risk of unintended actions, and a reviewer with only Read and Grep cannot edit files. An agent that holds tools outside its job tends to use them, for example a synthesis agent that starts web searches instead of working with what it was given.",
            "A tool that you leave out of the tools list is not available to the subagent, and listing a tool does not pre-approve it. If you omit the tools field, the subagent inherits everything available to subagents, so name the tools whenever the role is narrow. disallowedTools removes specific ones from the inherited set.",
            "When one role needs a small piece of a broad capability, replace the broad tool by a constrained one. A document loader that checks the address against an allowed list is safer than a free fetch. For a frequent, small need, give the role a narrow scoped tool and route the hard cases through the coordinator, who owns the broad tools.",
          ],
        },
        {
          heading: "tool_choice",
          paragraphs: [
            "There are four options. auto lets Claude decide whether to call a tool, and is the default when tools are provided. any means Claude must call one of the tools, but you do not pick which. tool forces one named tool. none prevents tool use and is the default when no tools are provided.",
            "Use auto when answering in text is a valid outcome. Use any when a tool call is the only acceptable output, for example when your code parses a tool call and plain chat text would break the program. Use a forced tool when a particular step has to come first, such as extraction before anything else, and continue in follow-up turns once that result is back. With auto, the model may simply answer in text, so auto cannot guarantee a call.",
          ],
        },
        {
          heading: "Side effects of forcing a tool",
          paragraphs: [
            "With any or tool the API makes Claude's response start with a tool call, so the model emits no natural-language explanation before the tool_use block, even if asked. If you want context together with a specific tool, use auto and say in the user message which tool to use. Forcing a tool also skips thinking on every model that accepts it. Changes to tool_choice invalidate cached message blocks, though tool definitions and the system prompt stay cached.",
            "Not every model supports forced tool use. For the models the docs list (Claude Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1), any and tool return a 400 error. The docs then point to auto together with strict tool use, to guarantee schema-valid inputs, or to structured outputs when you need a fixed JSON shape. Manual extended thinking has the same restriction. Check the current table before you design around forcing.",
            "On models that do support it, any combined with strict tool use guarantees both that a tool is called and that its input follows your schema.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Giving every agent every tool to keep it flexible.",
            "Using any to make sure a particular tool runs first. It only guarantees that some tool runs.",
            "Using auto to guarantee a tool call.",
            "Leaving a synthesis or review agent with write or search tools it has no reason to use.",
            "Assuming forced tool use works on every model without checking the docs.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A research system has a synthesis subagent with the full web-search tool because it sometimes needs a quick fact check. In practice it starts searching for new sources on every run. It takes longer, brings in material the coordinator never saw, and the final report cites pages that the other agents did not vet.",
            "The fix is on the tool side. Remove the broad search from the synthesis agent, give it a narrow tool that looks up one fact in the already collected material, and send any larger question back to the coordinator. No prompt rule was needed.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 2.1 explains how descriptions decide which tool Claude picks. Topic 1.3 shows the tools field of a subagent definition. Topic 2.4 covers MCP tools, which add to the toolset an agent sees, and 2.5 covers the built-in tools of Claude Code.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Trim a toolset per role and test the four tool_choice options against the same request.",
      minutes: 40,
      outcomes: [
        "Show what an agent does with tools outside its role",
        "Restrict a subagent by naming its tools",
        "See what auto, any, a forced tool and none each guarantee",
      ],
      steps: [
        {
          action:
            "Define a research subagent with Read, Grep and WebSearch and a synthesis subagent with the same list. Ask the coordinator to write a short summary from a folder of notes. Print the tool calls of the synthesis subagent.",
          why: "This is the baseline in which every agent holds every tool.",
          expected: "Often the synthesis agent also searches the web, which was not its job.",
          hint: "Use parent_tool_use_id to tell which agent made which call.",
        },
        {
          action: "Give the synthesis subagent only Read and Grep and repeat the run.",
          why: "A tool outside the session cannot be misused.",
          expected:
            "No web calls from the synthesis agent, because the tool is not in its tool set.",
          hint: "Check the tool list of the init message.",
        },
        {
          action:
            'With the Messages API, define two tools (get_weather and get_time). Send "Hello, how are you?" with tool_choice auto, then any, then forced get_weather, then none. Print stop_reason and the block types each time.',
          why: "Each option guarantees something different.",
          expected:
            "auto may answer in text. any and the forced option return a tool_use block (if your model allows it). none returns text only.",
          hint: "If any or the forced option fails with a 400, read the docs table for your model, which is an answer in itself.",
        },
        {
          action:
            'Compare any and forced get_weather with the request "What time is it in Paris?".',
          why: "any lets the model choose the tool, while a forced tool does not.",
          expected:
            "any calls get_time. The forced option calls get_weather anyway, with whatever input it can fill in.",
          hint: "A forced tool gives you the call you asked for, not necessarily the answer you want.",
        },
        {
          action:
            "Optional: add a third narrow tool, lookup_note(id), and replace a broad fetch tool in a role with it. Write down in one sentence what the role can no longer do and who handles that now.",
          why: "Replacing a broad tool with a narrow one moves a decision to the coordinator.",
          expected: "A clear note of the lost capability and the route for the hard cases.",
          hint: "Name the owner of the broad tool explicitly: it should be the coordinator.",
        },
      ],
    },
  },
  "2.4": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "MCP (the Model Context Protocol) is an open standard that lets Claude Code connect to tools and data sources through servers. A server can offer tools, which the model calls, and resources, which are content. Claude Code can reach a server over remote HTTP, remote SSE, a local stdio process or WebSocket.",
            "The exam questions on this topic are mostly configuration decisions: where a server is defined, who gets it, where a secret lives, and whether something should be a tool or a resource. All four have a clear rule in the docs.",
          ],
        },
        {
          heading: "Three scopes, three questions",
          paragraphs: [
            "A scope answers two questions: in which projects does the server load, and is the configuration shared with the team? Local scope (the default) loads in the current project only, is private to you, and is stored in ~/.claude.json under that project's path. Project scope loads in the current project, is shared through version control, and lives in a .mcp.json file at the project root. User scope loads in all your projects, is private to you, and is also stored in ~/.claude.json.",
            "Local and user servers share a file, but not a meaning. The docs also note that the MCP term local scope differs from general local settings, which live in .claude/settings.local.json in the project directory.",
            "The decision rule: a server the whole team needs goes into .mcp.json and is committed. A personal or experimental server, or one with credentials you do not want in version control, goes into local scope. A server you want in every project, but only for yourself, goes into user scope. If the same server name is defined in several places, Claude Code connects once, using the highest-precedence source in this order: local, project, user, then plugin servers and claude.ai connectors. The whole entry of that source is used. Fields are not merged across scopes.",
            "For security, Claude Code asks for approval in interactive sessions before it uses a project-scoped server from .mcp.json. In claude -p runs, Agent SDK sessions and cloud sessions it cannot show that prompt, so it loads the servers without asking. This is worth remembering when a shared file adds a server to a CI job.",
          ],
        },
        {
          heading: "Secrets: expand, do not write",
          paragraphs: [
            "A committed .mcp.json must not contain a token. The docs support environment variable expansion in this file. ${VAR} expands to the value of the variable and ${VAR:-default} uses the default when the variable is not set. Expansion works in command, args, env, url and headers, so a header such as Authorization: Bearer ${API_KEY} keeps the token in each developer's environment while the structure is shared.",
            "If a variable is not set and has no default, the config still loads. Claude Code shows a warning in the output of claude mcp list and uses the literal ${VAR} text. The server then fails at run time, not at load time, so a missing variable looks like an authentication error. Add a default or set the variable.",
            "One detail is easy to miss. In the url and headers of a remote server, Claude Code reads certain credential variables as empty on purpose. These include its own ANTHROPIC_API_KEY and ANTHROPIC_AUTH_TOKEN and cloud provider credentials. This stops a project file from sending your own credentials to a server it names. A name such as API_KEY outside that set expands normally.",
          ],
        },
        {
          heading: "Tools and resources are different things",
          paragraphs: [
            "The MCP specification describes tools as model-controlled: the model discovers them and decides when to call them. It describes resources as application-driven: the host application decides how to bring them into context. A resource is data identified by a URI, such as a file, a database schema or application-specific information.",
            "In Claude Code you reference a resource with an @ mention in the form @server:protocol://resource/path, and the content is fetched and attached. The docs also say Claude Code provides tools to list and read resources when a server supports them. The practical point is the one the exam tests: if the agent keeps making exploratory calls just to learn what exists, such as which tables a database has, expose that catalogue as a resource, so it can see what is there at the start.",
            "A resource is not a way to hide an action. Anything that does something, like creating a ticket or restarting a service, is a tool.",
          ],
        },
        {
          heading: "Making MCP tools usable",
          paragraphs: [
            "MCP tools follow the same rules as any other tool (see 2.1): the model chooses from the name and the description. In Claude Code and the Agent SDK their names are mcp__<server-name>__<tool-name>, so the server name you register becomes part of the tool name.",
            "The docs also set limits that matter for design. A tool description and server instructions are cut at 4,096 characters if they load upfront, so put the critical words first. With tool search, only tool names and server instructions load at session start and the full definitions are loaded when needed, so many servers cost little context. Server instructions should say what kinds of tasks the tools handle and when to search for them. Large results are limited as well: a warning appears above 10,000 tokens and the default maximum is 25,000 tokens, configurable with MAX_MCP_OUTPUT_TOKENS.",
            "Errors should help the model recover. The specification separates protocol errors from tool execution errors. Execution errors, such as an invalid date format, are returned with isError true and are meant for the model to read and correct itself.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "A token written straight into .mcp.json.",
            "A personal experiment added to the project scope, so the whole team gets it.",
            "A custom server for something a maintained server already covers, for example a standard tracker.",
            "A thin description such as Searches data on a server that has many tools.",
            "A database schema that the agent has to discover through repeated queries.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team adds a Postgres server to .mcp.json with the full connection string, so everyone can query the analytics database. The file goes into the repository, and now the password is in the history. A new colleague also gets a second, experimental server that one engineer added for a weekend test.",
            "The fix has three parts. Move the credential into an environment variable and reference it with ${VAR}, and rotate the exposed password. Take the experimental server out of the shared file and re-add it with local scope. Expose the schema as a resource so the agent stops probing for table names.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "2.1 gives the description rules that apply to MCP tools too. 2.3 covers restricting which tools an agent holds, and the mcp__ naming is what you use in those lists. 2.5 covers the built-in tools that an MCP tool competes with when the model picks.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Set up a small MCP server in two scopes, keep its secret out of the repository, and see the difference between a tool and a resource.",
      minutes: 45,
      outcomes: [
        "Choose between local, project and user scope for a given need",
        "Share a server through .mcp.json without a secret in the file",
        "Tell when content should be a resource and when it should be a tool",
      ],
      steps: [
        {
          action:
            "In a scratch project, add a stdio server with the claude mcp add command, once with the default scope and once with --scope project. Look at where each entry was written.",
          why: "The scope decides who gets the server and where the entry lives.",
          expected:
            "The first entry is in ~/.claude.json under your project's path. The second creates or updates .mcp.json in the project root.",
          hint: "Use claude mcp list and open both files. Which one would a colleague get after a git clone?",
        },
        {
          action:
            "Change the project entry so that it needs a secret: a header or env value that reads ${DEMO_TOKEN}. Start Claude Code without the variable set and run claude mcp list.",
          why: "An unset variable does not stop the file from loading.",
          expected:
            "The config loads, the output carries a warning about the missing variable, and the literal ${VAR} text is what the server would receive.",
          hint: "Then set the variable, or give the entry a ${DEMO_TOKEN:-demo} default, and list again.",
        },
        {
          action:
            "Add the same server name to user scope with a different URL or command, and check which definition Claude Code uses.",
          why: "The precedence order decides which entry wins when a name is defined twice.",
          expected:
            "One connection, using the entry of the higher-precedence scope, with no merging of fields.",
          hint: "The order is local, project, user. Check the detail view of the server with /mcp.",
        },
        {
          action:
            "Write a tiny MCP server (or use a sample one) that offers one tool, lookup_note, and one resource, a notes index. Connect it and reference the resource with an @ mention in a prompt.",
          why: "A resource is chosen by you or the application, while a tool is chosen by the model.",
          expected:
            "The resource content is attached to your prompt, and the model answers from it without a tool call.",
          hint: "Resources are listed when you type @. If yours does not appear, check that the server declares the resources capability.",
        },
        {
          action:
            "Ask a question that needs the notes index with and without the resource mention, and count the tool calls in each run.",
          why: "A resource removes the exploration step.",
          expected:
            "With the mention the answer needs fewer calls. Write one sentence on which of your server's capabilities should stay a tool.",
          hint: "Anything with a side effect belongs in a tool.",
        },
      ],
    },
  },
  "2.5": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Claude Code and the Agent SDK share one set of built-in tools. The docs group them as file operations (Read, Edit, Write), search (Glob and Grep), execution (Bash), web (WebSearch and WebFetch), discovery (ToolSearch) and orchestration (Agent, Skill, AskUserQuestion and the task tools). This topic is about the first three groups and the habit of choosing the right one.",
            "The docs describe Glob as finding files by pattern and Grep as searching content with a regular expression. That single distinction answers many questions: the file name is the question for Glob, and the text inside files is the question for Grep. Read, Write and Edit work with file contents: Read loads a file, Write creates or replaces one, and Edit changes part of an existing one.",
          ],
        },
        {
          heading: "Choosing the tool",
          paragraphs: [
            "Start from what you know and what you need. If you know a name pattern and want the files, use Glob, for example every test file in a folder. If you know a string, a symbol or an error message and want to know where it appears, use Grep. If you have found the file and need its content, use Read. To change a file, use Edit for a targeted change and Write when you replace the whole file or create a new one. Use Bash for what needs a shell, such as running tests, git commands or scripts.",
            "A wrong choice is not an error. It is a detour: Glob does not return callers of a function, since it never looks inside files, and Grep cannot list files by name. The agent then burns turns or draws the wrong conclusion from an empty result.",
          ],
        },
        {
          heading: "Exploring a codebase without flooding the context",
          paragraphs: [
            "Context is still worth keeping clean. The docs note that exploring a large codebase fills your context with file reads, and suggest delegating the exploration so only the findings come back. The best-practices page adds that running out of context is rare with current models, but a focused context gives better answers and costs less.",
            "A good exploration builds understanding in steps. Use Grep to find entry points, such as where a function is defined or called. Read only those files, follow their imports, and trace the flow from there. Reading every file up front is the opposite habit and the one the questions treat as the trap.",
            "A pattern for wrapper modules: a function may be used under another name, because a wrapper re-exports it. Find all names a module exports first, then search for each of those names. If you search only for the original name you miss the callers that go through the wrapper.",
            "The docs say subagents run in their own context window and report back summaries. Delegating the reading to a subagent is the way to keep the main conversation free for the actual change (see 1.2 and 2.3).",
          ],
        },
        {
          heading: "Parallel reads, sequential writes",
          paragraphs: [
            "The agent loop docs state that read-only tools such as Read, Glob and Grep can run concurrently when Claude requests several in one turn. Tools that modify state, such as Edit, Write and Bash, run one after another to avoid conflicts. So a good exploration asks for several searches at once, while edits are ordered.",
          ],
        },
        {
          heading: "Editing, and when Edit is not enough",
          paragraphs: [
            "Edit changes a piece of text that it locates by matching, and the match has to point to a single place. If the snippet appears several times, Edit has no unambiguous target. The answer is not to retry with the same short snippet. Either include more surrounding text to make the anchor unique, or read the whole file and write it back with Write.",
            "The cached docs do not describe this matching behaviour in detail, so treat the exact rules as something to check in the current tools reference.",
          ],
        },
        {
          heading: "Permissions and tool lists",
          paragraphs: [
            "You control which tools may run. In the SDK, allowedTools auto-approves the tools you list, for example a read-only agent with Read, Glob and Grep. disallowedTools blocks tools regardless of other settings. For a subagent, a tools list gives it only those tools. A reviewer that must never edit files gets Read, Grep and Glob. Rules can narrow a tool as well, such as Bash(npm *) to allow only matching commands. Note that allowedTools approves tools but does not remove the others, which is the difference from a tools restriction.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Glob to find the callers of a function.",
            "Grep to list files by extension.",
            "Reading the whole repository first to understand it.",
            "Retrying the same Edit snippet that matched more than once.",
            "Running an open-ended investigation in the main context.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "An agent is asked to rename a function and find everything that uses it. It starts with Glob for *.ts, reads fifty files, and then edits the definition. Two wrapper modules re-export the function under a shorter name, and nothing in the work found them. The build breaks later.",
            "A better run starts with Grep for the function name to find the entry points, lists the names each wrapper module exports, searches for each exported name, and only then reads and edits the files that matter. If an edit matches several lines, it adds more surrounding context or rewrites the whole file.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "The context limits behind this topic come back in D5. MCP tools (2.4) compete with these built-ins, so their descriptions need to be clear. Tool lists per agent (2.3) are how you keep a reviewer read-only.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Trace a function through a small codebase with narrow tool use, then compare it with a read-everything approach.",
      minutes: 40,
      outcomes: [
        "Pick Glob or Grep from the question you are asking",
        "Trace a function through wrapper modules by its exported names",
        "Keep exploration out of the main context with a subagent",
      ],
      steps: [
        {
          action:
            "Create a small project with a utility function, two wrapper modules that re-export it under other names, and four callers spread over the modules.",
          why: "You need a case where the obvious search misses callers.",
          expected:
            "A project of about ten files in which a search for the original name finds only some of the callers.",
          hint: "Make one wrapper rename the function with an alias, as in export { parse as parseInput }.",
        },
        {
          action:
            'Ask an agent, with a tools list of Read, Glob and Grep, "Find every place that uses the utility function." Print each tool call.',
          why: "This shows which tool the agent picks for which question.",
          expected:
            "Glob is used to find files by pattern and Grep to search content. Check whether the aliased callers were found.",
          hint: "If it misses them, your prompt can say to list each module's exports first and then search for every name.",
        },
        {
          action:
            "Repeat the run with an instruction to first list the exports of each wrapper module, then search for each name.",
          why: "Searching by all exported names is what finds the indirect callers.",
          expected: "All four callers are found, including those through the aliases.",
          hint: "Compare the number of files Read in both runs.",
        },
        {
          action:
            'Run a third version that says "read every file first." Compare how many files are read and how many tokens are used.',
          why: "Reading everything is the habit to avoid.",
          expected: "More files read for the same answer, and a larger context at the end.",
          hint: "The final usage figures of the run show the difference.",
        },
        {
          action:
            "Move the exploration into a subagent that holds only Read, Grep and Glob, and have the main agent act on its summary. Then add an Edit that matches in two places, and let the agent resolve it.",
          why: "A subagent keeps the reading out of the main context, and a non-unique match has to be fixed, not repeated.",
          expected:
            "The main context stays small. The agent adds context to the anchor or rewrites the file instead of repeating the same snippet.",
          hint: "Check the init message to see that the subagent has no Edit or Bash.",
        },
      ],
    },
  },
};
