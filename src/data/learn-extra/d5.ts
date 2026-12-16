import type { TopicExtras } from "../../types";

const CHECKED = "2026-12-16";

export const LEARN_EXTRA_D5: Record<string, TopicExtras> = {
  "5.1": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            'The context window is the model\'s working memory: everything in the request counts, including the system prompt, every message, tool results, images, documents, your tool definitions and the response itself. The docs make a point that is easy to skip: more context is not automatically better. As the token count grows, accuracy and recall degrade, a phenomenon the docs call context rot. So the job is not only "does it fit" but "what is worth keeping".',
            "In a long interaction two things happen at once. The history keeps growing, because each turn is added in full. And whatever you do to shorten it risks losing detail. Topic 5.1 is about managing that trade-off on purpose.",
          ],
        },
        {
          heading: "Keep the history, curate what is in it",
          paragraphs: [
            "The Messages API is stateless in the sense that matters here: the model only sees what you send. The docs describe the standard behavior as each turn's input holding all previous conversation history plus the new user message, with previous turns preserved completely. If you send only the latest message to save tokens, the model has no history, and the dialogue stops being coherent.",
            "That does not mean everything stays forever. The docs name two tools for long runs. Server-side compaction summarizes earlier parts of the conversation on the server so the conversation can go on past the window limit, and it is in beta for Claude 4.6 and later models. Context editing offers narrower strategies, such as clearing old tool results in agentic workflows and managing thinking blocks from earlier turns. Both are ways to curate, not to forget by accident.",
          ],
        },
        {
          heading: "Summaries lose exact facts",
          paragraphs: [
            'A summary of a long conversation turns precise statements into general ones. "Refund of 84.20 on order 5521, promised by Friday" becomes "customer wants a refund". Amounts, percentages, dates, order numbers and what the customer said they expect are the first things to blur, and they are exactly what a support or order agent needs later.',
            "The design answer is a separate block of case facts: a short structured list (customer, order, amounts, dates, promises, open questions) that you update as facts change and place in every prompt, outside the summarized history. The summary can stay vague because the facts that matter do not live in it. The cached docs back context rot and compaction, but not this block as a named feature. It is a design practice from the exam material.",
          ],
        },
        {
          heading: "Trim tool results before they pile up",
          paragraphs: [
            "A lookup that returns forty fields when five matter puts thirty-five fields of noise into every later turn, because tool results stay in the history. Trim the result to the relevant fields in your own code, before you hand it back as the tool_result. The built-in alternative is context editing, which can clear old tool results later. Trimming at the source is cheaper and keeps the signal in the context from the start.",
            "The same logic applies between agents. When a downstream agent has little room, upstream agents should return structured facts, citations and relevance scores, not long prose with their reasoning. The coordinator can then combine many results without filling its window (see also 1.2).",
          ],
        },
        {
          heading: "Where information sits",
          paragraphs: [
            "Position affects how well the model uses information. For long inputs the prompting docs say to put longform data at the top of the prompt, above the query, instructions and examples, and that placing the query at the end can improve quality by up to 30 percent in their tests, especially with complex multi-document input. They also advise wrapping each document in document tags with source metadata, and asking Claude to quote the relevant parts first for long-document tasks, so that it focuses on the relevant content.",
            'The exam adds a related rule: information in the middle of a long input is more likely to be missed than information at the start or the end. So put a summary of key findings at the beginning and organize details under clear headings. The "lost in the middle" effect itself is not in the cached docs. Treat the position of key findings as exam material.',
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Summarizing the whole conversation again and again until figures and dates are gone.",
            "Leaving full tool output in the context just in case.",
            "Putting key findings in the middle of a long input without headings.",
            "Sending only the last message to save tokens.",
            "Assuming a bigger window removes the need to curate. Context rot says otherwise.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A support agent runs for forty turns. Each lookup returns the full customer record, and every few turns the history is summarized into a shorter text. At turn thirty-five the customer asks about the promised refund. The summary says "the customer asked for a refund". The amount and the date are gone, and the agent quotes a number that sounds right and is wrong.',
            "The repair has three parts. A case-facts block with the amount, the order and the promised date goes into every prompt and is updated by code, not by summarizing. Lookups are trimmed to the five fields that matter. The long history can then be summarized or compacted freely, because nothing the agent must get exactly right lives only in it.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Subagents (1.3) keep a long task's detail out of the parent context. Tool design (2.1, 2.2) decides what a tool returns in the first place. Large codebases (5.4) apply the same ideas to exploration, and provenance (5.6) keeps source information with the facts you carry forward.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a small multi-turn agent for a made-up order desk and show how summarizing loses exact facts, and how a case-facts block and trimmed tool results fix it.",
      minutes: 45,
      outcomes: [
        "Show that repeated summaries blur amounts and dates",
        "Keep transactional facts in a block that goes into every prompt",
        "Trim a tool result to the fields that matter and see the token saving",
      ],
      steps: [
        {
          action:
            "Write a fake lookup_order function that returns about thirty fields for an order (address, items, internal codes, history). Script a conversation of about ten user messages in which the customer mentions an amount, a promised date and an order number in the first three turns, and asks about them again in turn ten.",
          why: "You need a long interaction where early facts are needed late.",
          expected:
            "A script of ten turns and a lookup that returns far more data than the questions need.",
          hint: "Make the facts specific, such as 84.20 and Friday the 14th, so you can check the answer by eye.",
        },
        {
          action:
            "Run the conversation with a rule that every three turns replaces the history by a summary written by the model. Ask the turn-ten question and compare the answer with the facts.",
          why: "This is the baseline: repeated summarizing.",
          expected:
            "The answer is vague, or a figure or date has changed. Note which facts survived.",
          hint: "Keep the summary prompt short and generic, as a real team would at first.",
        },
        {
          action:
            "Add a case_facts block that your code fills when the customer states an amount, date or order number. Put it at the start of every request, outside the summarized history. Repeat the run.",
          why: "Facts that must stay exact should not depend on a summary.",
          expected:
            "The turn-ten answer quotes the right amount and date, although the history was summarized.",
          hint: "Use simple labeled lines, for example amount: 84.20, and tell the model that this block is the source of truth.",
        },
        {
          action:
            "Trim the lookup result to the five fields the agent needs before it is returned as a tool_result. Compare input token counts per request for the trimmed and untrimmed runs.",
          why: "Tool results stay in the history, so their size is paid in every later turn.",
          expected: "Lower input tokens per turn, and the answers stay correct.",
          hint: "Read the usage field of each response to compare the numbers.",
        },
        {
          action:
            "Optional: move the order document into a long prompt of three documents. Put the question once at the top and once at the end, with the documents in document tags, and check whether the answers differ.",
          why: "The prompting docs advise longform data first and the query last.",
          expected:
            "You see whether the placement changes anything for your data. Write down the result honestly, even if it makes no difference at this size.",
          hint: "Use at least a few thousand tokens of filler documents, or the effect will not show.",
        },
      ],
    },
  },
  "5.2": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "An agent that handles requests for people needs a rule for when to stop and hand over, and for what to do when a request is unclear. In the exam's customer-support setting, the agent can resolve many cases itself and should pass a case to a human in specific situations, not whenever it feels unsure.",
            "The cached docs do not have a page on escalation design. This topic follows the exam material, and the one documented anchor is the general advice in the prompting docs: for actions that are hard to reverse, affect shared systems or could be destructive, ask the user before proceeding, and when the user's intent is ambiguous, default to providing information and recommendations rather than acting. Read the rest as design guidance, not as a documented feature.",
          ],
        },
        {
          heading: "Good reasons to escalate",
          paragraphs: [
            "Three situations call for a handover. The customer explicitly asks for a human. The policy has a gap or an exception, so the agent has no rule to apply. Or the agent cannot make real progress, for example because the tools keep failing or the same step repeats without result.",
            "Complexity alone is not on the list. A case with many steps that the agent can do is still the agent's case. Escalating it wastes human time and teaches nobody anything.",
          ],
        },
        {
          heading: "Explicit request: hand over at once",
          paragraphs: [
            'If the customer says "I want to talk to a person", the agent hands over immediately, without investigating first and without trying to persuade. The request is the decision. An agent that starts solving the problem after such a request overrides the customer.',
            "Frustration is different. A customer who is annoyed but has not asked for anyone, and whose problem the agent can fix, gets an acknowledgement and an offer to solve it. If the customer then repeats the wish for a human, the agent hands over. Do not read an angry tone as a request.",
          ],
        },
        {
          heading: "Unreliable signals",
          paragraphs: [
            "Two signals look attractive and mislead. Sentiment says how the customer feels, not how hard the case is: a calm customer can have a case the policy does not cover, and an angry one can have a trivial problem. And the model's own confidence score is a weak measure of real complexity, because self-reported confidence does not track the difficulty of the case in any way you have verified. Confidence is only useful as a signal once you have checked it against real outcomes (see 5.5). That point is exam material, not a documented rule.",
          ],
        },
        {
          heading: "Policy gaps and ambiguous matches",
          paragraphs: [
            "When the policy is silent, the agent should not invent a rule. A customer asks for a price match with a competitor, and the policy covers only your own site: that is a gap, and the right move is to escalate with the facts. The same holds for exceptions that the policy does not authorize.",
            "Ambiguity in data is handled differently. If a lookup returns several customers with the same name, the agent asks for another identifier, such as an email address or an order number. It does not pick the most likely match. A wrong guess could expose another person's account. This follows the documented advice to ask before irreversible or consequential action, applied to identity.",
          ],
        },
        {
          heading: "Writing the criteria into the prompt",
          paragraphs: [
            "Escalation criteria belong in the system prompt, as explicit rules with a few examples of cases to escalate and cases to resolve, including the borderline ones. This is explicit criteria (4.1) and few-shot examples (4.2) applied to a decision. A good set says: escalate on an explicit request; escalate on a policy gap or exception; for an unclear lookup ask for another identifier; do not escalate on tone alone; and include an example of a frustrated customer with an easy fix that the agent resolves.",
            "When the handover happens, the agent should pass a compact summary: who the customer is, what was asked, what was tried, and what is open. The human should not have to ask everything again (compare the structured error context in 5.3).",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Escalating because the customer sounds angry.",
            "Trying to solve the problem first after an explicit request for a human.",
            "Using the model's own confidence number as the trigger.",
            "Guessing among several matching customers.",
            "Inventing a policy where there is none, for example granting a price match.",
            "Escalating every long or complex case.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "An agent escalates whenever the sentiment is negative. Half of the escalations are customers who want a simple address change and are annoyed about the wait. Meanwhile a calm customer asks for a competitor price match, the agent finds no rule, makes up a generous answer and promises it.",
            "The prompt is rewritten with criteria. Escalate on an explicit request, on a gap in the policy (the price match) and when no progress is possible. Do not escalate on tone: acknowledge the frustration, fix the address and offer help. Two examples show the difference. The first group of escalations disappears and the price match reaches a person who can decide.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Explicit criteria and examples (4.1, 4.2) are the tools for writing the rules. Hooks (1.5) can enforce a hard rule, such as a refund above a limit that must always go to a person, regardless of what the model decides. Review routing by confidence (5.5) and error handling across agents (5.3) cover the other situations where something needs a human.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Write a support agent prompt with escalation criteria, test it on a fixed set of ten messages, and fix the cases where it escalates too much or too little.",
      minutes: 40,
      outcomes: [
        "Turn escalation rules into explicit criteria with examples",
        "Handle an explicit request, a policy gap and an ambiguous lookup differently",
        "Measure the decisions against a written answer key",
      ],
      steps: [
        {
          action:
            "Write a short policy (about eight lines) for a made-up shop: returns within 30 days, refunds to the original payment method, no price matching, no exceptions for sale items. Write ten customer messages that cover: an explicit request for a human, an angry customer with an easy fix, a calm price-match request, a name that matches three customers, and plain cases. Write the right decision for each: resolve, ask for an identifier or escalate.",
          why: "You need an answer key before you judge the prompt.",
          expected: "A policy, ten messages and ten expected decisions.",
          hint: "Include at least two cases where the decision is not obvious from the tone.",
        },
        {
          action:
            'Write a first system prompt with only "be helpful and escalate when appropriate". Run the ten messages and compare the decisions with your key.',
          why: "This is the baseline with no criteria.",
          expected:
            "Some wrong decisions: an escalation on tone, a guess among customers, or an invented price match.",
          hint: "Make the agent end each reply with a line DECISION: resolve, ask or escalate, so you can compare by script.",
        },
        {
          action:
            "Add explicit criteria: escalate at once on an explicit request, escalate on a policy gap or exception, ask for another identifier when a lookup returns several matches, and do not escalate on tone alone. Run again.",
          why: "Explicit rules replace the model's guess about when to hand over.",
          expected:
            "The explicit request, the price match and the ambiguous name are handled as in your key.",
          hint: "Say what to do in each case instead of only what to avoid.",
        },
        {
          action:
            "Add two short examples: a frustrated customer with an easy fix that the agent resolves, and a borderline case with the reason for the decision. Do not use your test messages as examples. Run again and note any remaining errors.",
          why: "Examples teach the borderline decisions that rules do not settle.",
          expected:
            "The angry-but-easy case is resolved and the decisions match the key for at least nine of ten messages.",
          hint: "If one case keeps failing, look at which rule it seems to fall under and make the boundary explicit.",
        },
        {
          action:
            "Optional: add a handover summary format (customer, request, what was tried, what is open) and check it for the escalated cases.",
          why: "A human who gets the case should not have to start over.",
          expected:
            "Each escalation contains a summary that someone could act on without reading the whole chat.",
          hint: "Keep it to four labeled lines.",
        },
      ],
    },
  },
  "5.3": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "In a system of several agents, a failure in one part is normal. A source times out, a tool returns an error, a subagent runs out of turns. What matters is what the failure looks like to the agent that has to decide next, usually the coordinator (1.2). If it sees a precise, honest report it can decide well. If it sees nothing or a vague message, it guesses.",
            "The cached docs cover the lower layer: how a tool reports an error, and what Claude does with it. The structured error context for coordinators is a design pattern from the exam material, not a documented field.",
          ],
        },
        {
          heading: "How tool errors reach the model",
          paragraphs: [
            "When a client-side tool fails, you return a tool_result with is_error set to true and the message in the content. In the Agent SDK the field is isError, and a handler that throws an uncaught exception does not stop the loop: the SDK turns the exception into an error result with the raw message and the loop continues. If you catch the error yourself and return isError, Claude sees the message you compose. You can add context the raw exception lacks, such as which request failed or what to try instead.",
            'The docs advise instructive error messages. Instead of "failed", say what went wrong and what Claude should try next, for example "Rate limit exceeded. Retry after 60 seconds." That gives Claude the context it needs to recover or adapt without guessing. Server tools such as web search are different: you do not send is_error results for them. The API returns the error inside the tool\'s result block, and Claude usually continues with another approach or an explanation for the user.',
          ],
        },
        {
          heading: "What a subagent should pass up",
          paragraphs: [
            'Between agents, the same principle gets bigger. "Search unavailable" tells the coordinator nothing: not whether the source was unreachable or empty, not what was tried, not whether another route exists. A useful failure report has four parts: the failure type (timeout, access denied, invalid query), what was attempted, any partial results, and possible alternatives (another source, a retry later, a narrower query).',
            "The cached docs show related facts. A subagent that stops at its maxTurns limit has its output marked as partial in the Agent tool result, so Claude knows the run is unfinished. A subagent cut off by an API error after producing text returns that partial output with a note that it did not finish. One that produced nothing fails with an error message. And a subagent can be resumed with its full history. All of this serves the same goal: the parent should know that, and how, a result is incomplete.",
          ],
        },
        {
          heading: "Failure versus empty result",
          paragraphs: [
            "A search that ran and found nothing is a valid result: the answer is none. A search that timed out is not a result at all. If a subagent turns a timeout into an empty list, the coordinator reads it as a successful search with no hits and builds its conclusions on a gap it cannot see. This is the central mistake of the topic. Keep the two apart in the data: a status for success or failure, and the list only when the search ran.",
            "The first reaction to a transient problem belongs to the subagent: a retry with a short delay, or the same query on a second route. It passes up only what it could not fix, together with what it tried. Sending every hiccup to the coordinator floods it and defeats the point of delegation.",
          ],
        },
        {
          heading: "Neither hide nor halt",
          paragraphs: [
            "There are two opposite errors. One hides the failure by returning an empty or default result. The other stops the whole workflow because one part failed. The middle path continues with what worked and says what is missing. A research task with five sources and one timeout still produces a report on four, and the report states that the fifth could not be read.",
            "That last step is part of the final synthesis. Mark coverage: which findings are well supported by several sources, and which areas have gaps because a source was unavailable. The reader can then judge the answer, and a later run can fill the gap.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Returning an empty list when a source times out.",
            "Stopping the whole task because one subagent failed.",
            'Reporting only a generic "unavailable" without type, attempt or alternative.',
            "Sending every transient error to the coordinator instead of retrying locally first.",
            "A final report that sounds complete although a source was missing.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A coordinator researches a market with three subagents: news, filings and patents. The patent database times out. The patent subagent catches the exception and returns an empty list, so that the coordinator's code keeps working. The final report says that there are no relevant patents. Readers take that as a finding.",
            "The repaired subagent retries once after a pause. When that fails too, it returns a failure status with the type (timeout), the query it tried and the alternative it suggests (try a second index, or run again later). The coordinator finishes with news and filings, and the report says that the patent area could not be checked and why. The same facts allow a later targeted retry.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "The coordinator pattern (1.2) is where the reports are used, and tool descriptions and error messages (2.2) are where they start. Escalation (5.2) decides when a human takes over after errors. Provenance (5.6) carries the information about which source supports which finding into the final synthesis.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a coordinator with two small subagents or functions where one source fails on purpose, and make the failure visible in the final report.",
      minutes: 45,
      outcomes: [
        "Return a structured failure report instead of an empty result",
        "Retry a transient failure locally before passing it up",
        "Write a final summary that states coverage and gaps",
      ],
      steps: [
        {
          action:
            "Write two search functions over small local data sets, for example notes_a and notes_b. Make the second one raise a timeout error on demand through a flag. Write a coordinator that calls both and combines the hits into a short report, with the naive behavior: a failed search returns an empty list.",
          why: "This baseline shows how a failure disappears.",
          expected:
            "With the flag on, the report looks like a normal report with no hits from the second source.",
          hint: "Keep the data small, three or four lines per source, so you can see what is missing.",
        },
        {
          action:
            "Change each search to return a result object with status (ok or failed), results, and for a failure the type, the query tried, partial results and a suggested alternative. Print the object for the failing source.",
          why: "The coordinator needs facts to decide, not a bare word.",
          expected: "An object where an empty successful search and a timeout look different.",
          hint: "Test both cases: a query with no hits and a query during a timeout.",
        },
        {
          action:
            "Add one local retry with a short delay inside the search function. Make the flag fail only the first call, then succeed. Run again and count how many errors reach the coordinator.",
          why: "Transient problems are the subagent's job.",
          expected:
            "No failure reaches the coordinator in the transient case. A permanent failure still does.",
          hint: "Pass up the number of attempts in the failure object.",
        },
        {
          action:
            "Let the coordinator build the final report from the result objects. For each source, state either its findings or the reason it is missing, and add a short coverage line. If you use the Messages API, return the failure to a model as a tool_result with is_error true and ask it to write the report.",
          why: "A report must show gaps instead of hiding them.",
          expected:
            "The report names the failed source, the failure type and what could be done, and still contains the findings from the other source.",
          hint: "Compare the report with the baseline from step 1 and check that a reader would notice the gap.",
        },
        {
          action:
            "Optional: make both sources fail permanently and check what the coordinator does. Decide whether it returns a report with no findings or an error, and write the reason.",
          why: "The rule neither hide nor halt has a limit: with nothing to report, saying so is the honest result.",
          expected:
            "A clear message that no source could be read, with both failure reports attached.",
          hint: "Make sure this case does not look like a report that found nothing.",
        },
      ],
    },
  },
  "5.4": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "The context window holds every message, every file that was read and every command output. The Claude Code docs say running out of it is now rare, because most current models have a 1M-token window and compact on their own, but a focused context still gets better answers and costs less. The platform docs add that accuracy and recall degrade as the token count grows (context rot). In a large codebase this shows up as vague answers. Instead of naming the class it found two hours ago, the model talks about typical patterns.",
            "The topic is therefore not about fitting more in. It is about deciding what stays in the main conversation, what lives in a file, and what is done somewhere else and comes back as a summary.",
          ],
        },
        {
          heading: "Keep exploration out of the main context",
          paragraphs: [
            "Reading many files costs context, and most of what was read is not needed again. The docs recommend delegating research to subagents. A subagent runs in its own context window and returns only its summary, so the verbose output stays there. Typical jobs are running tests, fetching documentation, processing logs, or tracing how one flow works through the code.",
            "Two limits are worth knowing. A subagent starts with a fresh, isolated context: it does not see the conversation history or the files already read, so the delegation message must carry what it needs. And the work should be self-contained and able to return a summary. A task that needs constant back-and-forth with the main conversation is a poor fit.",
          ],
        },
        {
          heading: "Carry findings across phases",
          paragraphs: [
            "Large explorations run in phases: map the structure, then dig into one area, then plan the change. At each boundary, write down what the phase found and put that summary into the prompt of the next one. Without it the next phase starts cold and repeats the discovery.",
            "For findings that must survive a full context, use a file. The prompting docs recommend persisting information in a notes file, using structured formats such as JSON for state data like test results or task status, and freeform text for progress notes. Git adds a log and restorable checkpoints. A file lives outside the window, so it is not lost when the context is compacted or cleared, and a new session can read it.",
          ],
        },
        {
          heading: "Compact, clear, or start fresh",
          paragraphs: [
            "Claude Code compacts the conversation automatically before the context window fills. You can steer it: /compact with a focus such as keeping the API changes and the test commands, or a section in CLAUDE.md that says what to preserve when summarizing. The /rewind menu can also summarize only the part of the conversation that has gone stale.",
            "/clear resets everything and is for unrelated tasks. The docs add a second use: if you corrected Claude twice on the same issue and it is still wrong, the context is cluttered with failed attempts, and a clean session with a better prompt usually does better. The prompting docs even suggest that, after a context reset, starting a new window and having the model read progress files and the git log can work better than compaction, because it can find state on the filesystem. Be explicit about where to look.",
          ],
        },
        {
          heading: "Recovering after a crash",
          paragraphs: [
            "The Agent SDK keeps sessions. A session can be continued (the most recent one) or resumed by its ID, and the agent then has the files it read and the decisions it made. A fork starts a new session with a copy of the history, and the original stays unchanged.",
            "Resuming a session is not the same as the manifest pattern from the exam material. A manifest is a file where each agent records its state, such as what is done and what was found. After a crash the coordinator loads it and puts the relevant parts into the prompts of new agents, so no exploration is repeated. The cached docs do not describe this pattern, and the notes say so; it is a design pattern, and what the docs do show is its parts: state in files, sessions that can be resumed, and summaries.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Exploring the whole codebase in the main conversation.",
            "Relying on the model to remember a finding from hours ago instead of writing it down.",
            "Starting each phase with nothing carried over.",
            "Restarting the whole exploration after a crash although earlier results could have been saved.",
            "Copying a full transcript into a subagent instead of a short, specific task.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team asks one session to find every place where a legacy payment client is used, understand each call site, and then plan the migration. The session reads sixty files. By the end it describes the migration in generic terms and misses a wrapper class it found at the start. The context holds everything, but the early finding is buried under later output.",
            "The repaired approach: subagents map the call sites in groups and each returns a short list with file, function and the way the client is used. The main session writes the merged list to a notes file, then plans from the list. When the session is interrupted, a new one reads the notes file and continues. Nothing important depends on the model's memory of the first hour.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Subagent isolation is the same mechanism as in the coordinator pattern (1.2). Case-facts blocks and trimming (5.1) handle the same pressure in a conversation, and failure reports (5.3) say what a subagent passes up. Provenance (5.6) matters when summaries are merged across phases.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Explore a medium-sized folder with the help of a notes file and a subagent, then interrupt the work and continue it in a fresh session from the file alone.",
      minutes: 40,
      outcomes: [
        "Delegate verbose exploration and keep only a summary",
        "Persist findings in a structured notes file",
        "Resume work in a new session from the file instead of the chat",
      ],
      steps: [
        {
          action:
            "Pick a folder with at least 30 files, for example an open-source project. Ask Claude Code a broad question in the main session, such as where one concept is implemented and how the pieces connect, without any delegation. Run /context or watch the usage display to note how much of the window is used afterwards.",
          why: "You need a baseline to see what delegation saves.",
          expected:
            "A number for the context used and an answer that you can rate for how specific it is.",
          hint: "Write the number down. Use /clear afterwards so the next steps start clean.",
        },
        {
          action:
            "Repeat the question, but tell Claude to use a subagent for the exploration and to return a list with file, function and one line about its role. Compare the context usage and the answer with step 1.",
          why: "The verbose reading happens in the subagent's context, and only the summary returns.",
          expected: "Less context used, and an answer that names specific files.",
          hint: "State the output format in the request so the summary is short and comparable.",
        },
        {
          action:
            "Ask Claude to write the list into a file, for example findings.json, with fields for path, role and open questions. Add a second file progress.md with what is done and what is next.",
          why: "Files survive compaction and clearing. Structured data suits JSON, notes suit text.",
          expected: "Two files in the project folder that someone else could read and understand.",
          hint: "Keep them outside the source folders you are studying, so they do not mix with the code.",
        },
        {
          action:
            "Run /clear. Start the next phase with a prompt that names both files and asks the question for a second area of the code. Check that Claude reads the files first and uses them.",
          why: "This tests recovery. The chat history is gone, the state is not.",
          expected:
            "The new answer builds on the findings from the file and adds new entries without repeating the first exploration.",
          hint: "Be explicit about where to look: name the files in the prompt.",
        },
        {
          action:
            "Optional: fill the context on purpose with a long task, then run /compact with an instruction about what to keep. Ask a question about an early finding and see whether it survives.",
          why: "You learn what compaction keeps and why a file is safer for exact details.",
          expected: "You know which details survived and which you would rather keep in the file.",
          hint: "Note the difference between the answer before and after compacting.",
        },
      ],
    },
  },
  "5.5": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "This topic is about the decision to trust a model's output without a person looking at it. The cached docs do not have a page on review workflows or confidence calibration, so nothing here is a documented API feature. The content follows the exam material and ordinary evaluation practice, and it should be read that way.",
            "Related facts do appear in the docs. Structured outputs validate that the result has the shape of your schema, and the SDK re-prompts on a mismatch. That checks the format. It cannot tell you whether a value in the right format is correct. The prompting docs, in a research example, suggest tracking confidence levels in progress notes to improve calibration. The rest is method.",
          ],
        },
        {
          heading: "The average hides the weak spot",
          paragraphs: [
            "Suppose an extraction system reads invoices, receipts and contracts and reports 97 percent accuracy. That number mixes types and fields. It is possible that invoices are near perfect and contracts are far worse, or that one field, such as a date, fails often. If contracts are rare in the test set, they barely move the average.",
            "So measure accuracy per document type and per field, and look at the weakest cell, not the mean. A segment with too few examples cannot be judged at all, which is a finding in itself: collect more labelled examples before trusting it.",
          ],
        },
        {
          heading: "Confidence has to be calibrated",
          paragraphs: [
            "You can ask the model for a confidence value per field, and it is useful as a signal. But a number the model writes is not a probability. A field marked 0.9 may be right 70 percent of the time or 99 percent. To make the number mean something, compare it with reality on a labelled validation set: group the extractions by confidence level and measure how often each group is correct. Then choose a review threshold per field from that evidence, for example the level above which the error rate is acceptable.",
            "Keep the validation set separate from any examples you used to tune the prompt. Otherwise the check flatters the system.",
          ],
        },
        {
          heading: "Routing and sampling",
          paragraphs: [
            "With calibrated thresholds, the routing is simple. High-confidence results go through, low-confidence results go to people, and so do sources that are ambiguous or contradict each other. Reviewer time is limited, and this puts it where mistakes are most likely.",
            "Do not stop looking at the high-confidence group. Take a random sample from it, stratified by document type, and have people check it regularly. This keeps the error rate measured, and it can find new kinds of errors, for example after a new template or a changed input source. If you only review what the model flags, you never learn what it is confidently wrong about.",
          ],
        },
        {
          heading: "Order of steps",
          paragraphs: [
            "Validate first, automate second. Measure by segment, calibrate, set thresholds, and only then reduce human review, and then reduce it step by step while sampling continues. The wrong order is to cut review because the overall number looks good and to look for problems later.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Automating because the overall accuracy is high.",
            "Treating the raw confidence number as a probability.",
            "Dropping all review of high-confidence results.",
            "Spreading reviewer time evenly instead of by uncertainty.",
            "Tuning the prompt and judging it on the same examples.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A company extracts amounts and dates from three document types. Overall accuracy on a test set is 97 percent, so the team stops human review for everything above 0.8 confidence. Three weeks later the finance team finds wrong dates in scanned contracts. Contracts were 4 percent of the test set, and their date accuracy was never measured separately. The model was also often confident about them.",
            "The repair has four parts. Measure accuracy per type and field and find the weak cell. Calibrate on labelled data and set a higher threshold for contract dates. Route low-confidence and ambiguous items to people. Keep a stratified random sample of high-confidence results in review so the next unknown weakness shows up early.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Escalation (5.2) is the support version of the same question: when does a person take over. Schemas that make fields nullable and add checks (4.3) reduce wrong values, and validation loops (4.4) catch format errors, but only measurement against labels shows the real error rate. Provenance (5.6) tells a reviewer where a value came from.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Measure a small extraction system by segment, calibrate its confidence on labelled data and decide which results need review.",
      minutes: 45,
      outcomes: [
        "Compute accuracy per document type and per field",
        "Check how well a stated confidence matches reality",
        "Choose a review threshold and a sampling rule from data",
      ],
      steps: [
        {
          action:
            "Create 30 short synthetic documents of three types, for example invoice, receipt and letter, with known values for three fields. Make one type deliberately harder, with messy dates or odd layouts. Store the true values in a labels file.",
          why: "You need ground truth. Synthetic data lets you know the right answer and control where the weakness is.",
          expected: "Thirty documents and a labels file with the correct values per field.",
          hint: "Use only invented data. Do not use real personal or customer documents.",
        },
        {
          action:
            "Write a prompt or a small script that extracts the three fields as JSON and adds a confidence value from 0 to 1 per field. Run it on all documents and save the results.",
          why: "This is the system under test.",
          expected: "A results file with value and confidence for each field of each document.",
          hint: "Use a JSON schema or tool definition so the format is stable.",
        },
        {
          action:
            "Compute overall accuracy, then accuracy per document type and per field in a table. Compare the overall number with the weakest cell.",
          why: "The point is to see the average hide the weak spot.",
          expected: "An overall number that looks fine and one cell that is clearly worse.",
          hint: "A cell with only two or three documents is too small to trust. Note that.",
        },
        {
          action:
            "Group the field values by confidence, for example below 0.6, 0.6 to 0.8, 0.8 to 0.9 and above, and compute the share correct in each group. Decide a review threshold per field from that table.",
          why: "This is calibration: it tells you what a confidence value means for this system.",
          expected:
            "A table showing whether higher confidence really means more correct, and thresholds that you can justify.",
          hint: "If the groups are too small, merge them and say so in your notes.",
        },
        {
          action:
            "Write the routing rule: what is accepted, what goes to review, and what random share of accepted results is still sampled, stratified by type. Apply it to the results and count how many items people would look at.",
          why: "Review capacity is limited and sampling keeps the error rate honest.",
          expected:
            "A short rule and a count showing the review effort, with the weak type getting the most attention.",
          hint: "Check that every document type appears in the sample.",
        },
      ],
    },
  },
  "5.6": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A research system gathers claims from many sources, compresses them and writes one answer. In that chain it is easy to lose the link between a claim and the place it came from. Once the source is gone, a reader cannot check the claim and the system cannot tell a well-supported finding from a weak one.",
            "The cached docs support one part directly: how to give a model several documents together with their metadata. The rest of the topic, claim-source mappings and conflict handling, is a design from the exam material, and the notes say so.",
          ],
        },
        {
          heading: "Content and metadata travel separately",
          paragraphs: [
            "The prompting docs advise structuring multi-document input with XML tags: each document in a document tag, with the text in one subtag and the source and other metadata in others, and an index on the document. They also advise asking the model to quote the relevant parts of the documents first, and then to answer based on those quotes. The quote step grounds the answer in the text and gives you the excerpts for the mapping.",
            "Treat this as the input side. What you want out is a structured record per claim: the claim, the source (URL or document name), a short excerpt, and the date. If a subagent produces these records, the synthesis step has something to preserve and merge, instead of a paragraph of prose with no origin.",
          ],
        },
        {
          heading: "Keep the mapping through every stage",
          paragraphs: [
            "Attribution is lost in the step where text is shortened. A summary that says that adoption grew by 40 percent is cheaper than the version with its source, but it cannot be repaired later. So tell each stage to pass on the mappings, and tell the synthesis agent to merge them: when two sources support one claim, both stay attached. The cost in tokens is small compared with a result nobody can verify.",
          ],
        },
        {
          heading: "Conflicts and dates",
          paragraphs: [
            "Two sources can give different numbers for the same thing. Choosing one silently turns a disagreement into a false certainty. Keep both values with their sources, and add what explains the gap if you know it, such as the method or population. The coordinator or a person decides how to reconcile it. The synthesis should show the conflict instead of resolving it quietly.",
            "Dates matter here. A figure from 2023 and one from 2025 may both be right. Collecting the publication or collection date in the structured record lets the report separate a real contradiction from a change over time.",
          ],
        },
        {
          heading: "Established versus contested",
          paragraphs: [
            "The final report should say which findings are well established, for example confirmed by several independent sources, and which are contested or rest on a single source. This is the same idea as coverage in 5.3: the reader sees how much weight each claim can carry. A single list that treats every finding alike hides that.",
          ],
        },
        {
          heading: "Fitting form",
          paragraphs: [
            "Different content needs different shapes. Financial figures read best in a table, news in prose, technical findings in a structured list. Forcing everything into one format loses information, for example a table cell that has no room for the method behind a number.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Summarising without sources to save space.",
            "Picking one of two conflicting numbers and dropping the other.",
            "Calling two figures contradictory when they are from different dates.",
            "Presenting every finding in the same bullet list.",
            "Having the synthesis step silently resolve conflicts that a person should see.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A coordinator asks three subagents about the size of a market. One returns 12 billion, another 9 billion. The synthesis agent writes that the market is about 10 billion and cites nothing. A reader later finds a report that says 12 and asks where the 10 came from. Nobody can tell.",
            "In the repaired version each subagent returns records with the claim, source, excerpt and date. The synthesis lists 12 billion (source A, 2025, includes services) and 9 billion (source B, 2023, hardware only), notes the difference in scope and date, and marks the market size as contested. The reader can decide, and a follow-up can check the two sources.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "The coordinator that merges results is described in 1.2, and failures that leave gaps in 5.3. Structured output schemas (4.3) are the natural way to make the claim record reliable. Confidence and review (5.5) decide which contested claims go to a person.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a small research pipeline whose answer keeps a claim for each source, shows conflicting values with dates and separates established from contested findings.",
      minutes: 40,
      outcomes: [
        "Wrap documents with source metadata in the prompt",
        "Produce structured claim records with source, excerpt and date",
        "Write a synthesis that shows conflicts instead of hiding them",
      ],
      steps: [
        {
          action:
            "Write four short invented source documents about one topic, for example the number of users of a fictional product. Make two of them give different numbers, with different dates, and one give a number that agrees with one of them. Save them as files with a name and a date each.",
          why: "You need controlled input with a built-in conflict and a date explanation.",
          expected: "Four files, with a conflict you know about in advance.",
          hint: "Write the dates and the scope of each number into the documents so that the explanation exists.",
        },
        {
          action:
            "Put the documents into one prompt, each in a document tag with an index, a source tag and a content tag. Ask the model to quote the relevant passages first and then list the claims it finds.",
          why: "Tags keep content and metadata apart, and quotes ground the claims.",
          expected: "A list of quotes tagged by document, then claims that refer to them.",
          hint: "Ask for the quotes in their own tag so that you can check them against the files.",
        },
        {
          action:
            "Define a JSON schema for a claim record with claim, source, excerpt and date, and have the model return a list of records. Check by hand that each excerpt really appears in its source.",
          why: "A fixed shape makes the mapping survive later steps, and the check catches invented excerpts.",
          expected:
            "A valid list of records in which every excerpt can be found in the file named as its source.",
          hint: "A record whose excerpt you cannot find is a finding about the model, not about your code.",
        },
        {
          action:
            "Give the records to a second prompt that writes the final summary. Instruct it to keep both values when sources disagree, to give sources and dates, and to separate established from contested claims.",
          why: "This is the synthesis step where attribution is normally lost.",
          expected:
            "A summary in which the conflict is visible and each statement points to a source.",
          hint: "Compare it with a summary that you ask for without these instructions.",
        },
        {
          action:
            "Optional: add a table for the numbers and prose for one narrative source. Check whether the report becomes easier to read than a single bullet list.",
          why: "Different content needs a fitting form.",
          expected: "A short report with a table for figures and text for the rest.",
          hint: "Put the date and source in a column, not in a footnote.",
        },
      ],
    },
  },
};
