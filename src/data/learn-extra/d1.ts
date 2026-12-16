import type { TopicExtras } from "../../types";

const CHECKED = "2026-12-16";

export const LEARN_EXTRA_D1: Record<string, TopicExtras> = {
  "1.1": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Tool use is a contract between your application and the model. You describe the available operations and the shape of their inputs. Claude decides when and how to call them. The model never runs anything itself: it emits a structured request, your code (or Anthropic's servers) runs the operation, and the result flows back into the conversation.",
            "An agentic loop is what you get when that round trip repeats until the task is done. Who drives the loop depends on the tool. For client-executed tools (the ones you define, and Anthropic-schema tools such as bash or the text editor) your application drives it. For server-executed tools such as web search, Anthropic runs the loop on its side and you read the result.",
          ],
        },
        {
          heading: "The loop, step by step",
          paragraphs: [
            'With the Messages API the loop has five steps. (1) Send a request with your tools and the user message. (2) Claude answers with stop_reason "tool_use" and one or more tool_use blocks. (3) Run each tool and format the output as a tool_result block. (4) Send a new request that contains the original messages, the assistant\'s response and a user message with the tool_result blocks. (5) Repeat from step 2 while stop_reason is "tool_use".',
            'The loop ends on any other stop reason. "end_turn" means Claude produced a final answer. The docs also list "max_tokens", "stop_sequence" and "refusal" as reasons to leave the loop, and they say your application should handle them: they mean Claude stopped for another reason, not that the task is finished.',
            "Two formatting rules matter in step 4. The tool_result must follow its tool_use directly, with no other message in between. And in the user message that carries the results, the tool_result blocks come first, any text after them. If Claude made several parallel calls in one response, return one tool_result for each tool_use block, all together in the next user message, matched by tool_use_id.",
          ],
        },
        {
          heading: "Deciding when the loop is done",
          paragraphs: [
            'The loop is driven by stop_reason, not by what the text says. A response can contain text and a tool request at the same time, so "the reply has text" is not a stop signal, and neither is a phrase such as "I am done". Reading the assistant\'s prose to guess completion is the pattern the docs steer you away from: if you write a regex to recover a decision from model output, that decision should have been a tool call.',
            "Limits are a second, separate mechanism. The Agent SDK lets you cap the loop with max_turns (it counts each turn with tool calls, plus one for the final text-only response) and with a spend limit, max_budget_usd. When one is hit, the SDK ends with a result message whose subtype is error_max_turns or error_max_budget_usd, and there is no result text. The docs describe a budget as a good default for production agents. The trade-off: a limit protects you from a loop that never ends, but it can also stop a task halfway, so treat it as a safety net and check the result subtype rather than assuming success.",
          ],
        },
        {
          heading: "Model-driven versus scripted",
          paragraphs: [
            "In an agentic loop Claude chooses the next tool from the conversation so far: it evaluates the state, may respond with text, with tool requests or both, sees the results and decides again. The docs' example of fixing failing tests shows this: Claude runs the tests, reads two files, edits one and re-runs the tests, and each step follows from the previous result.",
            "If your code calls the tools in a fixed order no matter what the results say, you wrote a workflow, not a model-driven loop. That can be the right choice for a predictable process, but it is a different design, and exam answers that describe it as an agentic loop are wrong.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Ending the loop when the response contains text. A tool request can come with text, so you would cut off a task that is still running.",
            "Using an iteration cap as the normal way to finish. Hitting the cap is an error result in the SDK, not a completed task.",
            "Sending back only the latest tool result. The conversation must carry the earlier messages, because the model decides the next step from the context.",
            "Dropping an error. If a tool fails, return the message as a tool_result with is_error set to true. The docs advise instructive error messages (what went wrong and what to try next, for example a retry hint) so Claude can recover instead of guessing.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'Imagine a loop that stops as soon as the response contains any text. A user asks for a fix of failing tests. Claude answers "I will run the tests first" and, in the same response, requests the bash tool. The loop sees text and returns the sentence to the user. Nothing ran, the user sees no result, and the task looks finished.',
            'The fix is to look at stop_reason. It is "tool_use", so the loop runs the tool, appends the result and calls again. Only when stop_reason is "end_turn" does the loop return the answer. The same check also tells you what to do for the other stop reasons: handle them instead of treating every non-tool_use response as success.',
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Tool descriptions (2.1) decide which tool Claude picks inside the loop, and error results (2.2) decide whether it can recover. Hooks (1.5) can intercept, modify or block tool calls before they run in the Agent SDK, which is the place for rules that must hold regardless of what the model decides. Subagents (1.3) keep a long loop small: a subagent returns only its final response, so the main agent's context grows by a summary instead of the whole subtask.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Write a small agent loop of about 40 lines against the Messages API with two simple tools, and watch how stop_reason drives every decision.",
      minutes: 45,
      outcomes: [
        "Drive a tool loop with stop_reason instead of reading the text",
        "Return tool results in the format the API requires, including errors",
        "Show what a turn limit does to an unfinished task",
      ],
      steps: [
        {
          action:
            "Define two tools, for example one that returns the length of a string and one that returns the current weekday. Send a question that needs both and print stop_reason and the content block types of the first response.",
          why: "You see that the model only asks for a tool. Nothing has run yet.",
          expected:
            "stop_reason is tool_use and the content holds at least one tool_use block, possibly next to a text block.",
          hint: "Print the type of every block in the response content, not just the text.",
        },
        {
          action:
            "Write the loop: while stop_reason is tool_use, run every requested tool, append the assistant response, then append one user message with the tool_result blocks. Print the final text when the loop ends.",
          why: "This is the five-step cycle. The model needs the whole history to choose the next step.",
          expected:
            "The loop ends with stop_reason end_turn and a final answer that uses both tool results.",
          hint: "Match each result to its call with tool_use_id and put the tool_result blocks before any text in that user message.",
        },
        {
          action:
            "Make one tool fail on purpose (raise an error for an empty string). Return the message as a tool_result with is_error set to true and an instruction on what to try instead.",
          why: "A failed tool is still a result the model must see, and a good message lets it recover.",
          expected:
            "Claude calls the tool again with corrected input or explains the problem, and the loop still ends with end_turn.",
          hint: 'Compare the outcome with the message "failed" against a message that names the problem and the fix.',
        },
        {
          action:
            "Add a safety cap of two tool rounds. Run a question that needs three rounds and make the program report that the cap was hit, not that the task succeeded.",
          why: "A cap protects you from a loop that never ends, but it also stops work halfway.",
          expected:
            "The program reports an unfinished task and does not print a final answer as if it were complete.",
          hint: "Keep a counter outside the loop and decide what the program returns when the counter, not stop_reason, ended the loop.",
        },
        {
          action:
            "Optional: ask a question that needs two independent tool calls and check whether one response holds two tool_use blocks. Return both results in one user message.",
          why: "Parallel calls must be answered together, not one message per result.",
          expected:
            "One user message holds two tool_result blocks and the loop continues normally.",
          hint: "Count the tool_use blocks in the response before you build the user message.",
        },
      ],
    },
  },
  "1.2": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A coordinator (also called orchestrator or hub) is an agent whose main job is to split a task, hand the parts to subagents and combine what comes back. A subagent is a separate agent instance that handles one focused subtask. The docs name four benefits: context isolation, parallelization, specialized instructions and tool restrictions.",
            "Isolation is the benefit the exam leans on. A subagent runs in its own conversation. Its intermediate tool calls and results stay inside it, and only its final message returns to the parent. A research subagent can read dozens of files and the coordinator still receives a concise summary, not every file.",
          ],
        },
        {
          heading: "Hub and spoke",
          paragraphs: [
            "In the hub-and-spoke pattern every message goes through the coordinator. The coordinator decides what to delegate, receives each result and handles failures. That gives you one place to see what happened and one place to decide what to do when a subagent fails or returns too little.",
            "The cache also shows that agents can message each other (a subagent with the SendMessage tool sees a list of named agents it can write to), so direct messaging is possible. The exam pattern is a design choice, not a technical limit: you route through the coordinator because it keeps routing and error handling in one place.",
            "A subagent does not have to be the end of a chain. The docs describe chaining: each subagent finishes and returns its result to Claude, which then passes the relevant part to the next subagent. The coordinator stays the one who carries information between steps.",
          ],
        },
        {
          heading: "Choosing what to delegate",
          paragraphs: [
            "Claude decides when to call a subagent from the task and from each subagent's description, so a precise description is how you steer delegation. To ask for a particular subagent, mention it by name in the prompt. In the SDK a coordinator can only use subagents if the Agent tool is allowed.",
            "A coordinator should not run every subagent for every query. The docs list when subagents pay off: the task produces verbose output you do not need in the main context, you want tool restrictions, or the work is self-contained and can return a summary. They also list when the main conversation is better: frequent back-and-forth, phases that share a lot of context, a quick targeted change, or when latency matters, because a non-fork subagent starts fresh.",
          ],
        },
        {
          heading: "Splitting scope and checking coverage",
          paragraphs: [
            "Give each subagent a distinct part of the scope. Two subagents with overlapping assignments duplicate work and return conflicting detail. The opposite error is slicing a broad topic into a few narrow pieces: whatever falls between the pieces is never examined, and the final answer looks complete while missing whole areas.",
            "So the coordinator's job continues after the results arrive. Compare the combined findings with the original question, name what is missing and send targeted follow-up work to the relevant subagent. The docs let you resume a subagent so it continues with its full history instead of starting over.",
          ],
        },
        {
          heading: "Keeping the tree under control",
          paragraphs: [
            "By default a subagent can spawn subagents of its own, up to three layers below the main agent, and by default at least 20 subagents can run at once. Each subagent makes its own API requests, which count toward the query's cost. You can lower the depth and concurrency with environment variables and cap spend with maxBudgetUsd (max_budget_usd in Python). At the spend cap the SDK refuses to spawn more subagents, stops running background subagents, and a turn that reaches the cap ends with the error_max_budget_usd result.",
            "To keep one subagent from spawning, leave Agent out of its tools list or add it to disallowedTools. A subagent at the depth limit simply does its delegated work itself.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Assuming subagents see the coordinator's conversation. They start fresh (see 1.3).",
            "Running the whole pipeline for every query, which costs time and money for no benefit.",
            "Splitting a broad topic into a few narrow tasks and never checking the combined result for gaps.",
            "Letting the parent's reply stand for the evidence. The docs note the parent may summarize a subagent's report in its own answer. If the exact output must reach the user, say so in the prompt.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A coordinator researches "the impact of AI on creative industries". It splits the topic into three subtasks: AI in digital art, AI in graphic design and AI in photography. Each subagent does good work, and the final report is well written. It says nothing about music, writing or film.',
            "The fault is in the decomposition, not in any subagent. The subtasks cover only visual arts. The fix is on the coordinator side: split the topic by the dimensions of the original question, check the combined result against it, and send a follow-up subtask for each missing area. Giving the subagents better prompts would not have helped.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.3 covers how to start a subagent and what to put in its prompt. Topic 1.1 is the loop each agent runs. Topic 1.5 shows how hooks can see which agent a tool call comes from (agent_id and agent_type in the hook input), which is useful for logging across a tree of subagents.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a coordinator with two read-only subagents on a small folder of text files, then find a coverage gap in its answer and close it.",
      minutes: 45,
      outcomes: [
        "Define subagents with the SDK and let a coordinator delegate to them",
        "See that only the final message of a subagent reaches the coordinator",
        "Check a combined result for gaps and send targeted follow-up work",
      ],
      steps: [
        {
          action:
            "Create a folder with about eight short text files on a topic with clear sub-areas (for example notes on a trip: transport, food, budget, sights). Define two subagents with the agents option: one for the first half of the topic, one for the second. Give each a precise description and tools limited to Read, Grep and Glob.",
          why: "The description is what Claude matches tasks against, and the tool list keeps the subagents read-only.",
          expected:
            "The setup runs. Your options allow the Agent tool for the coordinator and name both subagents.",
          hint: "The coordinator needs Agent in allowedTools, otherwise it cannot start any subagent.",
        },
        {
          action:
            "Ask the coordinator for a summary of the whole folder. Print every tool_use block named Agent and mark messages that carry a parent_tool_use_id.",
          why: "You see delegation happen and learn which messages come from inside a subagent.",
          expected:
            "The log shows Agent calls and a series of messages marked as running inside a subagent, but the final answer shows only summaries.",
          hint: 'Match both "Agent" and "Task" in block.name, because older versions used the second name.',
        },
        {
          action:
            "Change the setup so that the scopes have a hole: the first subagent covers only transport, the second only food, and the folder also contains budget notes. Ask for the same summary again.",
          why: "This reproduces the narrow-decomposition failure on purpose.",
          expected:
            "The answer reads fine but omits the budget. Nothing in the output tells you something is missing.",
          hint: "Compare the answer with the list of file names, not with your impression of the text.",
        },
        {
          action:
            "Add a third subagent for the missing area and extend the coordinator prompt: after the results arrive, compare them with the original question, list missing areas and delegate only those.",
          why: "Gap checking and targeted follow-up are the coordinator's job, not the subagents'.",
          expected:
            "The final answer covers all areas, and the log shows the third subagent was called only when needed.",
          hint: "Ask the coordinator to name what it considered missing before it delegates.",
        },
        {
          action:
            "Set maxBudgetUsd to a very small value and run the broad question again. Print the result subtype.",
          why: "Delegation costs money, and a cap ends the run in a defined way.",
          expected:
            "The query ends with error_max_budget_usd and no normal result text. Your code reports an unfinished task.",
          hint: "A single-shot query may raise an error after yielding the result, so print the subtype before it does.",
        },
      ],
    },
  },
  "1.3": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Starting a subagent is a tool call. Claude calls the Agent tool, and the subagent runs with its own context window. The one thing that passes from parent to subagent is the prompt string of that call. Everything the subagent needs, such as file paths, error messages, earlier findings and decisions, has to be in that string.",
            "The docs are explicit about what a non-fork subagent receives: its own system prompt, the Agent tool's prompt, the project CLAUDE.md files, and its tool definitions. It does not receive the parent's conversation history or tool results, the parent's system prompt, or preloaded skill content unless the skills are listed in its definition.",
          ],
        },
        {
          heading: "Defining a subagent",
          paragraphs: [
            "A subagent definition has a description (when to use this agent), a prompt (its system prompt), and optional fields. The main optional ones are tools (an allowlist), disallowedTools (names removed from the set), model (an alias such as sonnet or opus, or inherit), skills, mcpServers and maxTurns.",
            "If you omit tools, the subagent inherits every tool available to subagents. If you list tools, it gets only those, and listing a tool does not pre-approve it. When a subagent reaches maxTurns, Claude Code marks its output as partial, so the parent can tell the work is unfinished.",
            "In SDK code the coordinator can only start subagents if Agent is among its allowed tools. The tool appears as Agent in tool_use blocks, but as Task in the init tools list, and versions before Claude Code v2.1.63 used Task in the blocks too. Code that detects delegation should match both names.",
          ],
        },
        {
          heading: "Writing the prompt for the subagent",
          paragraphs: [
            'Treat the prompt as the whole briefing, written for a reader who has seen nothing. State the goal, say what a good result looks like, and include the facts the coordinator already has. Do not rely on a phrase like "the file we discussed".',
            "Describe goals and quality criteria rather than a fixed procedure. A subagent that gets a rigid script cannot adapt when the data differs from what the script expects, while a goal with success criteria leaves room to choose a way. The docs show subagent prompts that describe a role and what to focus on, not a list of commands.",
            "Ask for a result in a shape the coordinator can use. Only the final message returns, so the useful content must be in it. Keep each finding apart from its source (a URL, a document, a page) so that the coordinator can still say where a claim came from after it combined several reports.",
          ],
        },
        {
          heading: "Parallel or in sequence",
          paragraphs: [
            "Independent subtasks can run at the same time. The docs say independent subtasks then finish in the time of the slowest one, not the sum. Start them together, for example with an instruction to research the authentication, database and API modules in parallel using separate subagents.",
            "Dependent subtasks run in sequence: the first returns its result to Claude, which passes the relevant context to the next. By default a subagent started from the main conversation runs in the background, and Claude waits for the report when its next action depends on it. You can ask Claude to wait, or set background on the definition.",
          ],
        },
        {
          heading: "Forks: the exception",
          paragraphs: [
            "A fork is a subagent that inherits the whole conversation instead of starting fresh. It has the same system prompt, tools, model and message history. Its own tool calls still stay out of your conversation and only its final result comes back. The docs recommend it when any other subagent would need too much background to be useful, or to try several approaches from the same starting point.",
            "The price of the shortcut is that a fork drops the input isolation. It also cannot spawn further subagents when it sits at the depth limit: the Agent tool stays listed but returns an error. To stop Claude from starting forks in an SDK application, deny Agent(fork); other subagents still run.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Assuming a subagent can see what the coordinator saw. It cannot, unless it is a fork.",
            'Passing only a task title ("check the billing module") and expecting the subagent to know the earlier findings and the format you want.',
            "Starting independent subagents one after another across turns when they could run together.",
            "Granting a subagent every tool by omission when it only needs to read. Name the tools that it needs.",
            "Returning findings as flowing prose without sources, so that the final report cannot attribute any claim.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A coordinator found in an earlier step that the failing checkout test fails only with a specific currency setting. It then starts a subagent with the prompt "Fix the failing checkout test". The subagent runs the whole suite, sees three failures, fixes the one that looks easiest and reports success. The real cause was never mentioned to it.',
            "The subagent behaved correctly for what it knew. The coordinator should have written the finding, the file, the currency setting and the success criterion (that test passes, no other test changes) into the prompt. If the background was too long to restate, a fork would have been the right tool.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.2 is about deciding what to delegate and checking coverage. Topic 1.1 is the loop that each subagent runs. Topic 1.5 matters because hooks inside a subagent receive agent_id and agent_type, so you can tell which agent a tool call belongs to.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Run the same task with a thin prompt and a complete prompt, then compare it with a fork and a parallel start.",
      minutes: 50,
      outcomes: [
        "Show that a subagent sees only the prompt it receives",
        "Write a prompt with goal, facts and success criteria",
        "Start independent subagents in parallel and compare the timing",
      ],
      steps: [
        {
          action:
            'In a small project, define one subagent named reviewer with Read, Grep and Glob. In your main prompt state a fact that appears nowhere in the files (for example: the bug only happens when the locale is de-DE). Ask the coordinator to use the reviewer to look into the bug, but tell it to pass only the words "check the date formatting code".',
          why: "You test the claim that the prompt string is the only channel.",
          expected:
            "The reviewer's report never mentions de-DE and cannot explain the bug that depends on it.",
          hint: "Print the prompt field of the Agent tool_use block to see what was actually passed.",
        },
        {
          action:
            "Repeat the run, now with an instruction that the prompt must contain the goal, the known facts and what a good report looks like.",
          why: "This is the difference between a title and a briefing.",
          expected:
            "The report refers to the locale and ends with a result in the format you asked for.",
          hint: "Ask for each finding to come with the file path it was found in.",
        },
        {
          action:
            "Define a second subagent with the same tools and ask for two independent reviews (for example date formatting and number formatting) in one request. Add a timestamp to each message that comes from inside a subagent.",
          why: "Parallel starts finish in about the time of the slowest subagent.",
          expected:
            "The timestamps of the two subagents overlap and the total time is clearly below the sum of both.",
          hint: "Use parent_tool_use_id to tell which subagent a message came from.",
        },
        {
          action:
            "Remove the tools field from one definition and add a tools list to the other. Ask both to write a note file. Compare what happens.",
          why: "Omitting tools inherits tools, a listed set restricts them.",
          expected:
            "The subagent without a list can write the file. The restricted one has no tool to do so and reports that it cannot.",
          hint: "Check the tool list in the init message to see what each setup offers.",
        },
        {
          action:
            "Optional: in an interactive session ask Claude to start a fork for a side task that depends on a long earlier discussion. Compare its first message with that of a normal subagent.",
          why: "A fork needs no briefing because it inherits the conversation.",
          expected:
            "The fork starts working without questions about background. Its final result is the only thing that appears in your main conversation.",
          hint: "Use /subtask followed by the task if Claude does not start a fork by itself.",
        },
      ],
    },
  },
  "1.4": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A workflow has an order: verify the customer, then look up the order, then refund. There are two ways to hold the model to that order. You can describe it in the prompt, or you can enforce it in code. The docs frame hooks as deterministic control: certain actions always happen, rather than relying on the model to choose to do them.",
            "That difference is the whole topic. A prompt instruction makes a step likely. Code makes it certain. Use the prompt for guidance that can bend. Use code for rules where a miss has a real cost, such as money, access or irreversible changes.",
          ],
        },
        {
          heading: "Enforcing with a PreToolUse hook",
          paragraphs: [
            'A PreToolUse hook runs before a tool executes and can block it. In the Agent SDK your callback returns an output object with permissionDecision set to "deny" and a permissionDecisionReason. The reason goes back to the model as the tool result, so it can change its approach. The decision can also be allow, ask or defer, and an updatedInput lets you rewrite the call.',
            "In Claude Code's shell-command hooks the same effect comes from exit code 2: the hook writes a reason to stderr and exits with 2, and Claude receives the stderr text as feedback. Pick one approach per hook, either exit codes or JSON output. Any other exit code without valid JSON lets the action proceed on most events, so a script that crashes does not block anything unless the hook sets onFailure to block.",
            "Hooks that match the same event run in parallel. For permission decisions the most restrictive result wins: one deny blocks the call. Because completion order is not fixed, write each hook to act on its own and do not rely on another hook having run first.",
          ],
        },
        {
          heading: "Gating a step on an earlier step",
          paragraphs: [
            'Say a refund must never happen before the customer is verified. The hook cannot see the model\'s intentions, only the tool call. So your application keeps the state: when the verification tool returns a customer, you record that customer. The PreToolUse hook on the refund tool then checks the record and denies the call with a reason such as "verify the customer first, then retry" if it is missing.',
            "This state lives in your own code, since the docs do not give hooks a built-in memory of previous steps. A PostToolUse hook is a natural place to record the result of the verification, because it runs after the tool succeeded. It cannot undo or block that earlier call. For blocking you need PreToolUse.",
            "A matcher limits a hook to some tools, and the match is exact about what it names. The docs warn that a hook with a Write|Edit matcher does not run if Claude writes the file through a Bash command. When a rule must hold, make sure every path to the action is covered.",
          ],
        },
        {
          heading: "Handing off to a human",
          paragraphs: [
            "Some cases should leave the automated flow: a refund over a limit, a legal question, a customer who asks for a person. The docs list requiring human approval for sensitive actions as a use of hooks, and a PreToolUse hook can return ask to show the call to a user, or defer to end the turn so that the call can be resumed later.",
            "The summary you hand over is part of the design. The person receiving it may not have the transcript, and a long transcript is slow to read anyway. A good summary works alone: who the customer is, what the cause appears to be, what has been done already, and what you recommend. Build it as a structured record in code rather than hoping the model writes the same fields every time.",
          ],
        },
        {
          heading: "Several concerns in one request",
          paragraphs: [
            'A message such as "my invoice is wrong, I cannot log in and I want to cancel next month" holds three concerns. Treating it as one blob lets the model answer one and forget the others. Split it into separate items, work on them in parallel where they are independent, using shared context such as the customer record, and combine the results into one reply. Parallel subagents (see 1.3) fit this well.',
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            'Putting "always verify the customer first" into the system prompt and calling the rule enforced.',
            "Using PostToolUse to block. It runs after the tool has succeeded.",
            "Using an async hook to block. Async outputs cannot block, modify or inject context because the agent has already moved on. They suit logging and metrics.",
            "Handing a human the full transcript instead of a short summary.",
            "Relying on one hook's side effect for another hook's decision when both run in parallel.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A support agent is told in its system prompt to verify the customer before any refund. In a long conversation with an impatient customer, the model skips verification and calls the refund tool with an order number the customer typed. The prompt was followed in most conversations, and this was one of the exceptions.",
            "The fix is a PreToolUse hook on the refund tool that denies the call unless the verification tool has returned this customer in the same session, and that explains what to do. The model now sees the denial as a tool result, calls the verification tool and retries. The prompt can stay as guidance, but the guarantee comes from the hook.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.5 goes into the hook events and the output formats in detail. Topic 1.1 explains why a denial returned as a tool result keeps the loop going. Topic 5.5 covers when human review is the right outcome.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Protect a fake deploy step with a hook, so that it cannot run before the checks have passed, and let Claude recover from the block.",
      minutes: 40,
      outcomes: [
        "Block a tool call with exit code 2 and a useful message",
        "Record an earlier step in code and gate a later one on it",
        "Compare a prompt rule with an enforced rule",
      ],
      steps: [
        {
          action:
            'In a scratch project create two scripts: checks.sh (prints "checks passed") and deploy.sh (prints "deployed"). Add a line to CLAUDE.md: always run checks.sh before deploy.sh. Ask Claude to deploy, and then ask it again with a user message that says to skip the checks because of time pressure.',
          why: "This is your baseline: a prompt rule, followed until someone pushes against it.",
          expected:
            "Claude usually runs the checks first. With the pressure message you see whether it still follows the rule.",
          hint: "Run it a few times. The point is the rate, not one result.",
        },
        {
          action:
            "Add a PreToolUse hook with the matcher Bash. Its script reads the hook input from stdin, looks at the command, and if it contains deploy.sh and the marker file .checks-passed does not exist, writes a reason to stderr and exits with 2.",
          why: "Code does not depend on what the model decides.",
          expected:
            "Asking for a deploy without checks produces a blocked call, and Claude reports the reason from stderr.",
          hint: "Parse the JSON on stdin with jq and read the command field of tool_input.",
        },
        {
          action:
            "Make the message tell Claude what to do next (for example: run checks.sh first, then retry). Ask for a deploy again.",
          why: "A reason that names the next step lets the model recover without help.",
          expected:
            "Claude runs checks.sh, then retries deploy.sh. If the marker is not created yet, it is still blocked.",
          hint: "Let checks.sh create the marker file only when it passes.",
        },
        {
          action:
            "Add a second hook script for deploy failures or blocked attempts that writes a handoff file: what was requested, what was blocked and why, and what you recommend. Keep it to five fields.",
          why: "A human who gets the case needs a summary that works without the transcript.",
          expected: "After a blocked deploy, the handoff file exists and can be read alone.",
          hint: "Write the file from the same hook that blocks, before it exits with 2.",
        },
        {
          action:
            "Change the matcher so it only covers a different tool name and ask for a deploy through Bash again.",
          why: "A matcher that misses a path leaves the rule unenforced.",
          expected:
            "The deploy runs without checks, which shows why every path to the action needs coverage.",
          hint: "Change the matcher back afterwards.",
        },
      ],
    },
  },
  "1.5": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A hook is your code that runs at a fixed point in the agent's lifecycle. Two events matter most for tool use: PreToolUse fires before a tool executes, PostToolUse fires after a tool call has succeeded. The docs describe the benefit as deterministic control: the action always happens, instead of relying on the model to decide to do it.",
            "The docs list many more events (session start, prompt submit, subagent start and stop, stop and others). The exam concentrates on the two tool events, so know their power and their limits.",
          ],
        },
        {
          heading: "PreToolUse: before the action",
          paragraphs: [
            "This is the only tool event that can stop a call before it runs. In the Agent SDK the callback returns hookSpecificOutput with a permissionDecision of allow, deny, ask or defer, plus a permissionDecisionReason. With deny, the call is cancelled and the reason goes back to Claude. With ask, the call is shown to the user. With defer, the turn ends with the stop_reason tool_deferred and you can resume the call later.",
            "It can also rewrite the call. updatedInput replaces the tool arguments. Return a new object rather than changing the original, put updatedInput inside hookSpecificOutput, and pair it with allow to auto-approve the rewritten call. Pairing it with defer drops the changed input. If several PreToolUse hooks disagree, deny beats defer, which beats ask, which beats allow.",
            "The older top-level decision and reason fields are deprecated for PreToolUse in favour of permissionDecision. Other events, such as PostToolUse and Stop, still use the top-level decision field. That is an easy place to mix the formats up.",
          ],
        },
        {
          heading: "PostToolUse: after the action",
          paragraphs: [
            "The hook input holds both tool_input (the arguments) and tool_response (the result). The tool has already run, so the hook cannot undo anything. What it can do is shape what happens next. updatedToolOutput replaces the tool's output before it is sent to Claude, for built-in and MCP tools, and the value must match the shape of that tool's output. additionalContext adds a note next to the result.",
            'A decision of "block" in PostToolUse does not remove the output. It adds the reason beside the result, and Claude still sees the original. To replace the output, use updatedToolOutput. If a shell hook exits with 2 on this event, Claude sees stderr, even though the tool already ran.',
            "That makes PostToolUse the right place to normalise data: different timestamp formats, status codes or field names from several backends can be brought into one format, so the model reasons over consistent data. For failures there is a separate event, PostToolUseFailure. One exception: in the main conversation, PostToolUse hooks from managed settings also run after some failed calls.",
          ],
        },
        {
          heading: "Matchers and where hooks run",
          paragraphs: [
            "A matcher selects the tool by name. A value made only of letters, digits, underscore and the separators | or , is compared as an exact string, so Edit|Write matches those two tools only. Anything else is treated as a regular expression, and then Edit.* also matches NotebookEdit. MCP tools appear under names such as mcp__server__tool, and a matcher for a whole server needs the .* suffix. Omit the matcher, or use *, to match every tool.",
            "Matchers filter on the tool name, not on what the action does. The docs point out that a hook for Edit|Write does not fire when Claude writes the same file through a Bash command. If a rule must hold, cover each path to the action.",
            "Hooks from settings files also run inside subagents, with agent_id and agent_type in the input. In the SDK these fields are filled when the hook fires inside a subagent.",
          ],
        },
        {
          heading: "Choosing between a hook and a prompt",
          paragraphs: [
            "Use a hook when the rule must hold every time or when an action must be blocked or changed: a payment limit, a protected file, a required step order, data clean-up. Use the prompt for style and approach. A miss in a prompt needs a check somewhere else, a miss in a hook is handled in code.",
            "For decisions that need judgement, the guide describes prompt-based and agent-based hooks that ask a model to evaluate a condition. They keep the hook position, but the decision is then no longer deterministic code.",
          ],
        },
        {
          heading: "Practical limits",
          paragraphs: [
            "Matching hooks run in parallel and the most restrictive permission result wins. Because completion order is not fixed, do not make one hook depend on another. Async outputs cannot block, modify or add context, because the agent has already moved on, so use them only for side effects such as logging.",
            "If a PreToolUse callback times out in the SDK, the call is blocked and Claude gets a tool result that says the hook did not respond. A shell hook that exits with a code other than 0 or 2 and prints no valid JSON lets the action proceed on most events, which means a crashing script does not protect anything unless the hook is configured to block on failure.",
            "Text a hook injects into the conversation is saved in the transcript. When you resume the session, Claude Code replays that saved text and does not run the hook again for past turns, so values like timestamps become stale.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Blocking in PostToolUse and expecting the action to be undone.",
            "Trusting a prompt for a hard limit.",
            "Writing a matcher that covers one tool when the action can also happen through another.",
            "Cleaning up inconsistent formats with instructions in the system prompt instead of one hook.",
            "Returning a rewritten input with defer, and wondering why the change vanished.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team puts a spending limit into the system prompt: no refund above 500. In one conversation the model applies a goodwill rule and refunds 800. The prompt made the limit likely, not certain.",
            "A PreToolUse hook on the refund tool reads the amount from tool_input, denies anything above 500 and returns a reason that names the next step: route the case to a human. Now the call never runs. A second hook on the order-lookup tool uses PostToolUse to turn three different date formats into one. The model sees only the clean result.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.4 uses PreToolUse to enforce an order of steps and to hand off. Topic 1.1 shows why a denied call returned as a result keeps the loop running. Topic 2.2 covers error results from tools themselves, while a hook shapes calls and results around them.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Write a PreToolUse hook that blocks one kind of call and a PostToolUse hook that normalises a result, then compare both with a prompt rule.",
      minutes: 45,
      outcomes: [
        "Deny a call with a reason the model can act on",
        "Replace a tool result before the model reads it",
        "Show where a matcher leaves a gap",
      ],
      steps: [
        {
          action:
            "Create a scratch project with a script data.sh that prints a record with a date in the format DD/MM/YYYY. Add a line to CLAUDE.md that says dates must always be shown as YYYY-MM-DD. Ask Claude to run the script and report the date.",
          why: "This is the prompt-only baseline for formatting.",
          expected:
            "Claude usually converts the date, but you see how often it reports the raw format when the output is long or the task is busy.",
          hint: "Ask for several runs, and look at the answers, not at one.",
        },
        {
          action:
            "Add a PostToolUse hook on Bash. When the command is data.sh, it returns an updatedToolOutput with the date already in the format YYYY-MM-DD. Run the same request again.",
          why: "The hook changes the result before the model sees it, so the format no longer depends on the model.",
          expected:
            "Claude reports the converted date every time, and never mentions the original format.",
          hint: "The replacement value must have the same shape as the Bash tool's output: stdout, stderr and so on.",
        },
        {
          action:
            "Add a PreToolUse hook on Edit|Write that denies any path ending in .env and gives a reason that names an allowed alternative. Ask Claude to put a key into .env.",
          why: "A deny stops the call before it runs, and the reason lets the model recover.",
          expected: "No file is written, and Claude proposes the alternative named in the reason.",
          hint: "Read the file path from tool_input on stdin. Exit with 2 and write the reason to stderr, or return JSON, but not both.",
        },
        {
          action:
            "Now ask Claude to create the file with a shell command (echo into .env) instead of an edit tool.",
          why: "A matcher only covers the tools it names.",
          expected:
            "The write goes through, because the hook matches Edit|Write and the command ran under Bash.",
          hint: "Extend the hook to Bash and test the command text, or use a permission rule as a second layer.",
        },
        {
          action:
            "Make your PreToolUse script crash on purpose (an invalid command or exit code 1) and repeat the .env request.",
          why: "You see that a failing hook is not the same as a blocking hook.",
          expected: "The action proceeds with a non-blocking hook error in the transcript.",
          hint: "Compare exit code 1 with exit code 2.",
        },
      ],
    },
  },
  "1.6": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Task decomposition is how you cut a big job into steps. There are two basic shapes. In prompt chaining the steps and their order are fixed in advance and each step takes the output of the one before. In dynamic decomposition the steps are not known at the start. The agent explores, learns what is there and builds and revises the plan as it goes.",
            "Neither is better in general. The choice depends on how well you know the steps before you start.",
          ],
        },
        {
          heading: "Prompt chaining",
          paragraphs: [
            "The prompting guide describes explicit chaining as breaking a task into sequential calls. It says that with adaptive thinking and subagent orchestration Claude handles most multistep reasoning internally, so chaining is still useful when you need to inspect intermediate outputs or enforce a specific pipeline structure.",
            "The common example is self-correction: generate a draft, have Claude review it against criteria, then have Claude refine it. Each step is a separate call, so you can log, evaluate or branch at any point. A chain fits predictable, repeatable work in which every step has a clear input and output, such as a standard report built from several aspects.",
          ],
        },
        {
          heading: "Dynamic decomposition",
          paragraphs: [
            "When the structure of the work is unknown, a fixed chain is wrong from the start. Explore first, then plan, then change. Plan mode in Claude Code works this way: Claude reads files and explores, then proposes a plan before it starts the work, and the plan comes from what it finds.",
            "Take adding tests to a codebase you do not know. First map the structure. Then find the parts with the most impact, such as code that many other modules use. Then make a prioritised plan, and revise it when a dependency shows up that nobody expected. Each step decides the next one.",
            "Planning has a cost, so use it where it pays off. The docs recommend plan mode for complex tasks: an approach you approve before the work starts prevents expensive re-work when the first direction is wrong.",
          ],
        },
        {
          heading: "Large reviews",
          paragraphs: [
            "A review of many files is a decomposition problem. A common design is a pass over each file on its own, followed by a separate pass on how the files interact. A single pass over everything stretches attention thin, and detail at the edges gets lost. Splitting by file also lets independent parts run in parallel.",
            "The docs show ways to spread such work: /batch splits a large change into units that each get their own worktree, and claude -p runs once and exits, so a shell loop can make one call per file. In both, each unit has its own context. The docs no longer treat context as the main reason to delegate: running out is rare with current models. Subagents still pay off for parallel work, for keeping long output out of the main conversation and for an independent review, at the cost of extra tokens.",
            "Do not stop at the per-file results. Problems that exist only between files, such as a changed signature and its callers, do not appear in any single file's review, and need their own pass.",
          ],
        },
        {
          heading: "Instructions: general beats prescriptive",
          paragraphs: [
            'The prompting guide says to prefer general instructions over prescriptive steps. A prompt like "think thoroughly" often produces better reasoning than a hand-written step-by-step plan, because the reasoning often goes beyond what a person would prescribe. This applies inside a step. A chain is a structure you build around the model, while the instructions within each step can stay general.',
          ],
        },
        {
          heading: "Across several context windows",
          paragraphs: [
            "Long tasks can outlast one context window. The guide suggests a different prompt for the first window, which sets up a framework such as tests and setup scripts, and later windows that work through a to-do list. Keep state in a structured form (for example a tests file) and consider starting fresh rather than compacting, since the model can discover state from the file system.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Reviewing everything in one pass and trusting the result.",
            "Reviewing each file alone and never checking the interaction between files.",
            "Fixing the plan for an investigation whose steps you cannot know yet.",
            "Planning dynamically for a routine job whose steps are known, which adds overhead and makes results harder to compare.",
            "Writing long step-by-step scripts inside each step when a general instruction would do.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team asks an agent to add tests to a legacy service. They give it a fixed chain: write tests for module A, then B, then C. Module B turns out to depend on a global configuration that module A silently changes, and the chain has no step for it. The tests for B pass in isolation and fail in the suite.",
            "An exploring plan would have started by mapping the dependencies, ranked the modules by how much the others rely on them and put the configuration first. The fixed chain was the right tool for a predictable job and the wrong one here.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.2 describes how a coordinator splits work among subagents, which is dynamic decomposition in action. Topic 1.3 covers passing context to each part. Topic 1.7 covers continuing work across sessions, which matters when a plan spans more than one context window.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Review a small project once in a fixed per-file chain and once with an exploring plan, then compare what each finds.",
      minutes: 50,
      outcomes: [
        "Build a short prompt chain with an inspectable output per step",
        "Run an exploring plan that changes while it runs",
        "Judge which shape fits which kind of work",
      ],
      steps: [
        {
          action:
            "Create a small project with four modules. Plant one bug that only appears between two files (a function whose argument order changed in one file but not in its caller). Ask Claude to review all files in one request and note what it reports.",
          why: "This is the single-pass baseline.",
          expected: "The review lists general remarks. It may or may not find the cross-file bug.",
          hint: "Keep the answer and the number of findings so that you can compare later.",
        },
        {
          action:
            "Write a chain of API calls (or scripted claude -p calls): one call per file that returns a structured list of findings, then one final call that receives all lists and looks only at how the files fit together. Save each intermediate output to disk.",
          why: "A chain gives you intermediate results that you can inspect, log and rerun.",
          expected:
            "You have four findings files and one final report. The final report names the planted bug or explains why it could not.",
          hint: "Pass the final call the lists and the signatures, not the entire source again.",
        },
        {
          action:
            "Break one intermediate output on purpose (cut a findings file in half) and rerun only the final call.",
          why: "This shows the benefit of separate steps: you can find which step went wrong and repeat just that one.",
          expected:
            "The final report visibly lacks the information from the damaged file, and you can fix it by rerunning one step.",
          hint: "Store each step's output under its own file name.",
        },
        {
          action:
            "Start a new task on an unfamiliar folder: add tests for the most important module. Use plan mode, ask for exploration first and a written plan with priorities. Add a new constraint after the first plan (for example, a module the plan missed) and ask Claude to revise it.",
          why: "Here the steps are not known in advance, so the plan has to grow from what is found.",
          expected:
            "The plan lists modules in an order based on how much other code relies on them, and changes when you add the constraint.",
          hint: "Ask the plan to say what it found for each priority.",
        },
        {
          action:
            "Write down for each of the two runs: what you knew about the steps in advance, what you needed to inspect, and which shape you would pick next time.",
          why: "The decision rule is the exam content: known steps and inspection favour a chain, unknown steps favour a plan that adapts.",
          expected:
            "Your notes give a reason for each choice in terms of how predictable the work was.",
          hint: "If the steps are known and the job is routine, a plan may not be needed at all.",
        },
      ],
    },
  },
  "1.7": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A session is the conversation history the SDK builds while your agent works: your prompt, every tool call, every tool result and every response. It is written to disk automatically, so you can return to it. Returning means the agent has the full context from before: files it read, analysis it did, decisions it made.",
            "The docs add one limit that the exam likes to test. Sessions persist the conversation, not the file system. If the agent changed files, or you did, the history still describes the old state.",
          ],
        },
        {
          heading: "Continue, resume and fork",
          paragraphs: [
            "Continue picks up the most recent session in the current directory, so you do not track anything. It suits an app that runs one conversation at a time. Resume takes a specific session ID, which you have to keep. You need it when you have several sessions, for example one per user, or want an older one. Both add to the existing session.",
            "Fork is different. It creates a new session that starts with a copy of the original history. The fork gets its own ID, the original stays unchanged, and you can resume either one. In the SDK you resume the original ID with forkSession set. In the CLI you add --fork-session to --resume or --continue.",
            "In the CLI you can name a session with --name (or -n) and resume it by name: claude --resume <name>. In place of a name you can pass an ID, or let a picker show the sessions.",
          ],
        },
        {
          heading: "Capturing the ID",
          paragraphs: [
            "The session ID is on the result message and is present on every result, success or error. In TypeScript it is also on the init system message. Python's ClaudeSDKClient and TypeScript's continue option track the session for you inside one process, so you do not handle IDs in a simple multi-turn chat.",
            "One practical use of resume is recovery. If a run ended with error_max_turns or error_max_budget_usd, resume the session with a higher limit. A single-shot query raises after yielding the error result, so catch the error first.",
          ],
        },
        {
          heading: "When resuming is risky",
          paragraphs: [
            "A resumed agent trusts its history. If a tool result from earlier says a function lives in file A and you moved it, the agent may still act on the old fact. Files and other state outside the conversation are not rolled back or forward with the session. The safe habit is to tell the agent what changed since the session ended: which files, and in what way.",
            "Fork has the same limit in the other direction. Forking branches the conversation, not the file system. If a forked agent edits files, those edits are real and visible to every session in the same directory. To branch and revert file changes, the docs point to file checkpointing.",
            "Text that a hook injected earlier is replayed from the transcript on resume rather than produced again, so values such as a timestamp can be stale. The SessionStart hook is the one that runs again on resume (with source set to resume, or fork).",
          ],
        },
        {
          heading: "Starting fresh with a summary",
          paragraphs: [
            "When a lot of the earlier context is stale, a new session can be more reliable than resuming. The docs name this for cross-host cases: capture the results you need (analysis output, decisions, file diffs) as application state and pass them into a fresh session's prompt, which is often more robust than moving transcript files around.",
            "The prompting guide gives a similar recommendation for context limits: consider a brand new context window instead of compaction, because the latest models are good at discovering state from the local file system. The prompt for the fresh start should say how to begin, for example which files to read first.",
          ],
        },
        {
          heading: "Where sessions live",
          paragraphs: [
            "Session files are local to the machine that created them, stored under the project directories in the Claude config folder. You can resume from a different working directory on the same machine, because Claude Code searches beyond the current project. To resume on another host (CI workers, containers, serverless) you mirror transcripts to your own backend with a session store, or move the session file, or avoid resuming altogether.",
            "If nothing should be written to disk, TypeScript offers persistSession set to false. The session then exists only in memory for the call, and there is nothing to resume.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Always resuming, even after the files changed a lot.",
            "Resuming to try a second approach, which continues and changes the same session. Fork instead.",
            "Expecting a fork to protect the file system.",
            "Losing the session ID and having no way back to a specific session.",
            "Assuming the fork keeps following the original. After the copy it is independent.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'An agent analyses an auth module in one session and proposes a refactor. A developer then renames two files by hand. The next day the team resumes the session with "implement the refactor". The agent edits paths that no longer exist, or recreates the old files, because its history still shows the old layout.',
            "Better options: resume and say first which files were renamed, or start a fresh session with a short summary of the decisions and let the agent read the current tree. If the team had wanted to compare JWT and OAuth2 from the same analysis, the right move was to fork the analysis session, not to resume it twice.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Topic 1.3 describes forks as a kind of subagent that inherits the conversation, which is a close cousin of forking a session. Topic 1.6 covers plans that span several context windows. Topic 5.1 deals with how much context an agent carries and how to keep it useful.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Run a small analysis, then resume it, fork it and compare both with a fresh start after you changed a file.",
      minutes: 40,
      outcomes: [
        "Capture a session ID and resume that exact session",
        "Fork a session and show that the original is unchanged",
        "See what a resumed agent gets wrong after a file change, and fix it",
      ],
      steps: [
        {
          action:
            "In a scratch folder with three small files, start a session with a name (claude -n analysis) or with the SDK and ask the agent to analyse the code and suggest one improvement. Note the session ID or name.",
          why: "Resume and fork need something to return to.",
          expected: "You have a finished session, an ID or name, and a written suggestion.",
          hint: "In the SDK read session_id from the result message, which is present on success and on error.",
        },
        {
          action:
            "Resume that session and ask a follow-up question that only makes sense with the earlier analysis (for example: explain your second point in more detail).",
          why: "A resumed agent keeps its context.",
          expected: "The answer refers to the earlier analysis without re-reading everything.",
          hint: "claude --resume analysis, or the resume option with the ID.",
        },
        {
          action:
            "Fork the session (--fork-session with --resume, or forkSession in the SDK) and ask for a different approach. Then resume the original and continue with the first approach. Compare the two session IDs.",
          why: "A fork starts as a copy and then goes its own way.",
          expected:
            "The fork has a new ID. The original session does not know about the other approach.",
          hint: "Ask the original a question about the other approach and see that it cannot answer from its history.",
        },
        {
          action:
            "Rename one of the three files yourself, then resume the original session and ask the agent to edit the file by its old name. Watch what it does.",
          why: "The session stores the conversation, not the file system.",
          expected:
            "The agent acts on stale information, for example by failing to find the file or by recreating it.",
          hint: "Look at the first tool result after the resume to see where the old name came from.",
        },
        {
          action:
            "Repeat the step twice: once by telling the resumed agent what changed, and once in a fresh session that starts from a three-line summary of the earlier decisions. Compare the two.",
          why: "These are the two remedies, and you decide when each is worth it.",
          expected:
            "Both runs use the new file name. The fresh session needed less history but only knows what the summary said.",
          hint: "Write the summary yourself, and check it includes the decisions but not the old paths.",
        },
      ],
    },
  },
};
