/* Domain 4 of the core catalog (see catalog.ts) */
import type { Question } from "../../types";
import { examGuideSource } from "./catalog";

export const D4_QUESTIONS: Question[] = [
  {
    id: "core-d4-001",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s5",
    question:
      'Your CI review posts about 25 comments per pull request. Developers now dismiss roughly 70% of them, mostly remarks about naming style and about patterns the team uses on purpose, and they have started to overlook the comments about real bugs as well. The review prompt currently says: "Be conservative. Only report findings you are highly confident about." What is the most effective change?',
    options: [
      "Replace the general instruction with explicit criteria for which issue types to report, such as bugs and security problems, and which to skip, such as naming style.",
      "Add three few-shot examples of well-written review comments that show the desired format: location, issue, severity and a suggested fix.",
      "Add a second Claude instance that reads the first review and removes every finding it judges to be of low value before anything is posted.",
      "Limit the review to the five most important findings per pull request, so that developers only see a short and focused list of comments.",
    ],
    correct: [0],
    explanation:
      'The current prompt relies on vague instructions such as "be conservative", which the model cannot turn into a consistent decision about what to report. Explicit criteria name the categories that matter, such as bugs and security problems, and the ones to skip, such as naming style and deliberate team patterns. This removes the false-positive categories that make developers distrust the review, so comments about real bugs get attention again.',
    optionExplanations: [
      'General instructions such as "be conservative" do not improve precision; specific categorical criteria tell the model exactly which issues matter.',
      "Few-shot examples make the format consistent, but examples of good comments alone do not tell the model which categories of findings to leave out.",
      'A second instance without explicit criteria has the same vague notion of "low value", and it adds cost and latency.',
      "A fixed limit can hide real bugs on large pull requests and does not stop style remarks from taking the five slots.",
    ],
    source: examGuideSource(
      "4.1",
      'general instructions like "be conservative" or "only report high-confidence findings" fail to improve precision',
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Claude responds well to clear, explicit instructions. Being specific about the output you want can help enhance results.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "Don't drop the skip style part of that prompt. A reviewer that's asked to find problems will always find something.",
      },
    ],
  },
  {
    id: "core-d4-002",
    domain: "D4",
    objectives: ["O26"],
    scenario: "s6",
    question:
      "Your invoice extraction tool uses a JSON schema in which due_date is a required string. An audit of 400 extractions shows that about 12% of the invoices contain no due date, and for these the model returns plausible dates, often exactly 30 days after the invoice date. Downstream, these invented dates trigger incorrect payment reminders. What is the best fix?",
    options: [
      "Keep due_date required, but add a strong instruction to the prompt never to infer or invent dates that are not written in the document.",
      "Add a validation-retry loop that rejects dates exactly 30 days after the invoice date and asks the model to extract the due date again.",
      "Make due_date optional and nullable in the schema, and instruct the model to return null when the document does not state a due date.",
      "Force the extraction tool with tool_choice and enable strict schema mode, so that the model can only return values matching the schema.",
    ],
    correct: [2],
    explanation:
      "A required field forces the model to put something into due_date even when the invoice has none, so it produces a plausible guess, here the invoice date plus 30 days. Making the field optional and nullable gives the model a legitimate way to say that the information is missing. Instructions or strict schema mode do not remove that pressure, and retries cannot extract a date that is not in the document.",
    optionExplanations: [
      "As long as the schema demands a value, the model is pushed to provide one; the instruction alone does not remove that pressure (reasoning based on 4.3).",
      "Retries cannot help when the information is absent from the source document, and the heuristic would also reject correct 30-day dates.",
      "A nullable field lets the model report that the information is missing instead of fabricating a value to satisfy a required field.",
      "Strict schemas prevent syntax errors, not semantic errors: an invented date is still a valid string.",
    ],
    source: examGuideSource(
      "4.3",
      "preventing the model from fabricating values to satisfy required fields",
    ),
    docs: [
      {
        label: "Agent SDK docs: Structured outputs",
        url: "https://code.claude.com/docs/en/agent-sdk/structured-outputs.md",
        quote:
          "If the task might not have all the information your schema requires, make those fields optional.",
      },
      {
        label: "Claude API docs: Strict tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md",
        quote:
          "Setting strict: true on a tool definition guarantees Claude's tool inputs match your JSON Schema.",
      },
    ],
  },
  {
    id: "core-d4-003",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s6",
    question:
      "Contracts arrive continuously and must be extracted and validated within 30 hours of arrival. You move extraction to the Message Batches API, which completes a batch within at most 24 hours but gives no faster latency guarantee. After each batch completes, a downstream validation job needs up to 3 hours. You collect incoming contracts and submit them as one batch at a fixed interval. What is the longest submission interval that still guarantees the SLA?",
    options: [
      "Every 2 hours, which keeps each batch small and the queue of waiting contracts short.",
      "Every 3 hours, which produces eight batches per day of roughly equal size.",
      "Every 4 hours, the interval commonly used for a 30-hour SLA with 24-hour batch processing.",
      "Every 6 hours, which produces four larger batches per day and fewer jobs to monitor.",
    ],
    correct: [1],
    explanation:
      "Plan for the worst case. A contract that arrives right after a submission waits one full interval before it is sent. The batch can then take up to 24 hours, because the Message Batches API gives no faster guarantee, and validation adds up to 3 hours. So the interval plus 24 plus 3 must not exceed 30 hours, which allows at most 3 hours. Shorter intervals also meet the SLA, but 3 hours is the longest that does. Note: per the API docs, results are available after at most 24 hours, and requests not processed by then expire, so 24 hours is a ceiling, not a completion guarantee.",
    optionExplanations: [
      "Two hours also meets the SLA, but it is not the longest interval that does.",
      "In the worst case a contract waits a full interval, then 24 hours of processing and 3 hours of validation follow; 3 + 24 + 3 = 30 hours.",
      "Four hours fits a 30-hour SLA only without the validation step; here the worst case is 4 + 24 + 3 = 31 hours.",
      "This ignores the validation job: 6 + 24 + 3 = 33 hours.",
    ],
    source: examGuideSource(
      "4.5",
      "Calculating batch submission frequency based on SLA constraints",
    ),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote:
          "You can access batch results when all messages have completed or after 24 hours, whichever comes first. Batches expire if processing does not complete within 24 hours.",
      },
    ],
  },
  {
    id: "core-d4-004",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      'Your pipeline extracts line items from supplier invoices into a required items array. Invoices that list items in a table are extracted correctly in 98% of cases. Some suppliers instead describe deliveries in running text, such as "We delivered 40 units of the M8 bolts and two replacement pumps", and for these the array comes back empty in about 35% of cases. The prompt explains that items can appear in tables or in running text. What is the most effective improvement?',
    options: [
      "Make the items field nullable, so that the model can return null instead of an empty array when it cannot find a table.",
      "Show the model two or three sample invoices in the prompt, one with a table and one in running text, each with the items it should return.",
      "Extend the written instructions with detailed rules for recognizing items, quantities and units in sentences of running text.",
      'Add a validation-retry loop that sends the request again with the message "items must not be empty" whenever the array is empty.',
    ],
    correct: [1],
    explanation:
      "The model handles one document format reliably and the other poorly, although the instructions mention both. Few-shot examples that show correct extraction from each format, a table and a delivery described in prose, are the most effective way to get consistent results when instructions alone are not enough. They demonstrate what to extract from the unfamiliar structure, which also addresses the empty results for a required field.",
    optionExplanations: [
      "The items exist in these invoices; a nullable field would hide the failure instead of fixing the extraction.",
      "Examples for both formats show the model how to handle the case it currently misses.",
      "More rules can help a little, but written instructions alone are what has produced the inconsistent results so far.",
      "A retry tells the model that something is missing, but not how to find items in running text, so it is likely to fail again.",
    ],
    source: examGuideSource(
      "4.2",
      "Adding few-shot examples showing correct extraction from documents with varied formats",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure.",
      },
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Diverse: Cover edge cases and vary enough that Claude doesn't pick up unintended patterns.",
      },
    ],
  },
  {
    id: "core-d4-005",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      'Your purchase order extraction uses a validation-retry loop with up to three retries that include the validation error. Logs show that 70% of retries succeed, mostly for date and currency format errors. For about 8% of documents, however, the delivery_address field fails on all three retries. In these orders, the address section only says "Deliver to the address on the attached delivery note." What should you change?',
    options: [
      "Loosen the schema for delivery_address so that it accepts any free-text value, which lets these orders pass validation as well.",
      "When no delivery address is stated, have the model use the customer's billing address instead, so that the field is always filled.",
      "Keep retrying format errors, but stop when the address is absent from the document and route the order for review.",
      "Raise the retry limit to five and make the error message more specific, so that the model has more chances to find the address.",
    ],
    correct: [2],
    explanation:
      "Retries with error feedback work when the model made a fixable mistake, such as a wrong date format, which is why 70% of them succeed. They cannot work when the required information is not in the document at all: here the address is only on a delivery note the model never receives. The loop should keep retrying fixable errors and handle missing source information differently, for example by obtaining the delivery note or routing the order to a person.",
    optionExplanations: [
      "A looser schema would accept the placeholder sentence as an address and pass wrong data downstream.",
      "The billing address is a guess that is often wrong for deliveries; it fabricates a value instead of reporting that the real one is missing.",
      "Distinguishing fixable errors from absent information keeps the useful retries and avoids pointless ones.",
      "More retries cannot produce information that the provided document does not contain; they only add cost.",
    ],
    source: examGuideSource(
      "4.4",
      "Identifying when retries will be ineffective (e.g., information exists only in an external document not provided)",
    ),
    docs: [
      {
        label: "Agent SDK docs: Structured outputs",
        url: "https://code.claude.com/docs/en/agent-sdk/structured-outputs.md",
        quote:
          "If the task might not have all the information your schema requires, make those fields optional.",
      },
      {
        label: "Agent SDK docs: Structured outputs",
        url: "https://code.claude.com/docs/en/agent-sdk/structured-outputs.md",
        quote:
          "Structured output generation can fail when the agent cannot produce valid JSON matching your schema.",
      },
    ],
  },
  {
    id: "core-d4-006",
    domain: "D4",
    scenario: "s5",
    question:
      'In your CI pipeline, Claude generates a fix for each failing test and then, in the same session, is asked to "review your changes critically before committing". Over the last month, the self-review approved 96% of the fixes, but engineers later found subtle bugs, such as missing null checks and broken edge cases, in about one fix out of five. You want the review step to catch more of these issues. What is the most effective change?',
    options: [
      "Have each fix checked by a separate Claude session that sees only the diff and the failing test, not the conversation that produced the fix.",
      "Enable extended thinking for the self-review step, so that Claude reasons more thoroughly about its own changes before approving them.",
      "Make the self-review prompt stricter, telling Claude to assume that every change contains at least one bug and to search until it finds it.",
      "Give the self-review a detailed checklist covering null handling, edge cases and error paths, and keep it in the same session.",
    ],
    correct: [0],
    explanation:
      "A model reviewing its own work in the same session keeps the reasoning that led to the change, so it tends to confirm its own decisions. An independent instance that sees only the code, without the generator's context, looks at the change with fresh eyes and is more effective at catching subtle issues than review instructions or extended thinking within the same session. This explains the high approval rate despite real bugs.",
    optionExplanations: [
      "An independent reviewer without the generator's reasoning context is the most effective way to catch subtle issues.",
      "Extended thinking in the same session still starts from the reasoning that produced the change.",
      "Forcing the model to find a bug tends to produce invented findings (general experience, not stated in the guide), and the bias toward its own decisions remains.",
      "A checklist focuses the review, but the reviewer still shares the generator's reasoning and tends to confirm it.",
    ],
    source: examGuideSource(
      "4.6",
      "Using a second independent Claude instance to review generated code without the generator's reasoning context",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "A fresh reviewer does help, because it hasn't seen your reasoning, which is a different thing from delegating.",
      },
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote: "reviews the diff in a fresh subagent that hasn't seen your conversation.",
      },
    ],
  },
  {
    id: "core-d4-007",
    domain: "D4",
    objectives: ["O26"],
    scenario: "s6",
    question:
      'Your contract extraction schema has a contract_type enum with eight values. An audit found that 109 of 120 licensing agreements with a service component were labeled "service", that all 14 joint-venture contracts were labeled "partnership", and that contracts which the analysts themselves could not classify were spread across all eight values. Reporting is built on the eight categories but must not lose new or mixed contract types. How should the field change?',
    options: [
      "Turn contract_type into a free-text field, so that the model can describe the type of each contract in its own words.",
      "Add every type found in the audit as a new enum value, which brings the list to fourteen categories in total.",
      "Keep the eight categories and add a catch-all value with a free-text description, plus a value for contracts that cannot be classified.",
      "Keep the enum as it is, and instruct the model to choose the closest category carefully when a contract does not fit.",
    ],
    correct: [2],
    explanation:
      "The audit shows the model picking a known value even when none fits, and spreading unclassifiable contracts at random. Keeping the eight categories for reporting, adding a catch-all value with a description for new types, and a separate value for ambiguous cases lets the model record what it actually sees. Reporting keeps its categories, nothing is silently forced into the wrong one, and the descriptions show which new types deserve their own category.",
    optionExplanations: [
      "Free text loses the categories that reporting is built on.",
      "Six more values fix today's cases, but the next new type will again be forced into the closest value.",
      "A catch-all value with a description keeps the schema extensible, and an explicit value for ambiguity handles unclear contracts honestly.",
      "Choosing carefully still means choosing a wrong value when none fits; the schema leaves no correct option.",
    ],
    source: examGuideSource(
      "4.3",
      'Adding enum values like "unclear" for ambiguous cases and "other" + detail fields for extensible categorization',
    ),
    docs: [
      {
        label: "Agent SDK docs: Structured outputs",
        url: "https://code.claude.com/docs/en/agent-sdk/structured-outputs.md",
        quote:
          "The SDK supports standard JSON Schema features including all basic types (object, array, string, number, boolean, null), enum, const, required, nested objects",
      },
    ],
  },
  {
    id: "core-d4-008",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      "Your system extracts hours from scanned contractor timesheets: seven daily entries and a weekly total written by the contractor. On 4% of sheets the daily hours do not add up to the weekly total. Sometimes the extraction misread a digit, and sometimes the contractor simply added wrongly. Payroll must see every mismatch for review, and the extracted values must reflect what is written on the sheet. Which design fits?",
    options: [
      "Tighten the validation so that any extraction whose daily hours do not add up to the weekly total is rejected and not processed.",
      "Extract the weekly total as written and a total calculated from the daily hours, and set a flag whenever the two differ.",
      'Retry the extraction with the error "daily hours do not add up to the total" until the numbers match, then pass the result on.',
      "Recalculate the weekly total from the daily hours in code, and store only that value instead of the total written on the sheet.",
    ],
    correct: [1],
    explanation:
      "Schema validation guarantees the structure of the output, not that the values make sense together. Extracting the total as written alongside a total calculated from the daily entries, and flagging any difference, turns this semantic check into explicit data: every mismatch reaches payroll, and the values still show exactly what the contractor wrote. A reviewer can then see whether a digit was misread or the contractor made a mistake.",
    optionExplanations: [
      "Rejecting mismatches means sheets with genuine contractor mistakes can never be processed, although they must reach payroll.",
      "Both totals side by side plus a flag make every mismatch visible without changing what the sheet says.",
      "Retries can fix a misread digit, but for real contractor mistakes they push the model to alter correct values until they match.",
      "Replacing the written total discards the evidence of the contractor's mistake, so payroll can no longer see the mismatch.",
    ],
    source: examGuideSource(
      "4.4",
      'extracting "calculated_total" alongside "stated_total" to flag discrepancies',
    ),
    docs: [
      {
        label: "Claude API docs: Strict tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md",
        quote:
          "Setting strict: true on a tool definition guarantees Claude's tool inputs match your JSON Schema.",
      },
    ],
  },
  {
    id: "core-d4-009",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s5",
    question:
      "Your CI review comments on five categories. A month of data shows that security, bug and API-contract findings are accepted 85 to 90% of the time, while performance findings are accepted only 15%, mostly speculative remarks about loops over small collections. Developers have started dismissing all comments without reading them. You need their trust back within a week, and good criteria for performance findings will take longer to design. What should you do first?",
    options: [
      "Keep all five categories, but add the instruction to report performance issues only when Claude is certain about their impact.",
      "Write new performance criteria with concrete code examples of real and speculative issues, and deploy the improved prompt.",
      "Switch the whole review off until the performance criteria are ready, then switch it back on with all five categories at once.",
      "Pause the performance category, keep the other four running, and bring it back once its criteria have been reworked.",
    ],
    correct: [3],
    explanation:
      "One noisy category is undermining trust in the accurate ones. Pausing the performance findings removes the noise immediately, while security, bug and API-contract findings keep delivering value. In parallel, the team can design explicit criteria with examples for performance issues and reintroduce the category once its precision is acceptable. Better criteria are the right long-term fix, but they cannot be ready within the week the team has.",
    optionExplanations: [
      '"Only when certain" is the kind of general instruction that does not improve precision.',
      "Explicit criteria with examples are the right long-term fix, but designing them takes longer than the one week available.",
      "Switching everything off also removes the findings developers value, and trust has to be rebuilt from scratch.",
      "Pausing the noisy category restores trust quickly while the other categories keep providing value.",
    ],
    source: examGuideSource(
      "4.1",
      "Temporarily disabling high false-positive categories to restore developer trust while improving prompts for those categories",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "Don't drop the skip style part of that prompt. A reviewer that's asked to find problems will always find something.",
      },
    ],
  },
  {
    id: "core-d4-010",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s1",
    question:
      'Your compensation policy has explicit thresholds: a voucher for delays of one to two days, a shipping refund for three days or more, escalation when goods are damaged. Most conversations are handled correctly, but borderline messages such as "Two days late, and the box was dented but the contents seem fine" are not: in 50 similar cases the agent chose a voucher 21 times, a refund 18 times and escalation 11 times. Rules added last quarter for two such combinations each produced new borderline cases, and the combinations customers describe keep changing. How do you make these decisions consistent?',
    options: [
      "Add further thresholds to the policy, for example separate rules for dented packaging with intact contents and for partial delays.",
      "Set the temperature to 0, so that the agent always reaches the same decision when it sees the same kind of message.",
      "Ask the agent to name the policy rule it applied in every reply, so that its reasoning for each decision becomes visible.",
      "Add two to four borderline cases to the prompt that show which option was chosen and why the others were rejected.",
    ],
    correct: [3],
    explanation:
      "The policy is already explicit; the inconsistency arises in cases that sit between its rules. A few targeted examples of such borderline cases, each showing which option was chosen and why the alternatives were not, demonstrate the judgment the agent should apply. Because they teach reasoning rather than adding rules, they also help with variations that the examples do not cover word for word. Note: the guide recommends 2 to 4 targeted examples; Anthropic's general prompting docs suggest 3 to 5, so treat the number as a guideline.",
    optionExplanations: [
      "More thresholds cover today's borderline cases, but last quarter's added rules show that each new rule creates new boundary cases.",
      "A low temperature makes identical inputs more repeatable (general knowledge), but similar messages with different wording still get different decisions.",
      "Stating the rule makes decisions visible, but it does not tell the agent how to decide when two rules seem to apply.",
      "Examples that show the reasoning behind a choice teach the agent how to resolve ambiguous cases consistently.",
    ],
    source: examGuideSource(
      "4.2",
      "few-shot examples for ambiguous scenarios that show reasoning for why one action was chosen over plausible alternatives",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Include 3–5 examples for best results. You can also ask Claude to evaluate your examples for relevance and diversity",
      },
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure.",
      },
    ],
  },
  {
    id: "core-d4-011",
    domain: "D4",
    objectives: ["O27"],
    scenario: "s6",
    question:
      'Suppliers email invoices, credit notes and delivery notes to one intake address, without saying which is which. Your pipeline offers Claude one extraction tool per document type. Logs show that in 9% of requests Claude replies in prose, such as "This appears to be a credit note for order 4471", instead of calling any tool, and the pipeline then stops with a parsing error. The pipeline runs on a model that supports forced tool use. What is the most reliable fix?',
    options: [
      "Add a sentence to the prompt that every response must consist of exactly one tool call and no text, and keep tool selection automatic.",
      "Require a tool call on every request through tool_choice, while leaving the choice among the three extraction tools to Claude.",
      "Force the invoice tool through tool_choice, since invoices are the most frequent type, and correct the other types afterwards.",
      "Call all three extraction tools on every document, and keep the result whose output validates with the fewest errors.",
    ],
    correct: [1],
    explanation:
      'With automatic tool choice, the model may answer in text instead of calling a tool, which breaks the pipeline. Forcing one specific tool would guarantee a call but use the wrong schema whenever a document is not an invoice. Setting tool_choice to "any" combines both needs: Claude must call a tool, so the output is always structured, and it still chooses the extraction tool that matches the document. Note: the current API docs state that some newer models (such as Claude Opus 5.5 and Sonnet 5.5) reject tool_choice "any" and "tool" and recommend auto with strict tool use or structured outputs there.',
    optionExplanations: [
      "A prompt instruction makes tool calls more likely but cannot guarantee them, so some prose answers remain.",
      "Requiring some tool call guarantees structured output, and the choice of the matching schema stays with the model.",
      "Forcing one tool guarantees a call, but credit notes and delivery notes are then extracted with the wrong schema.",
      "Running every tool triples the cost and can still pick a wrong schema that happens to validate.",
    ],
    source: examGuideSource(
      "4.3",
      "to guarantee structured output when multiple extraction schemas exist and the document type is unknown",
    ),
    docs: [
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote:
          "any tells Claude that it must use one of the provided tools, but doesn't force a particular tool.",
      },
      {
        label: "Claude API docs: Define tools",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools.md",
        quote: "Not every model and setting supports forced tool use.",
      },
    ],
  },
  {
    id: "core-d4-012",
    domain: "D4",
    objectives: ["O28"],
    scenario: "s6",
    question:
      'You submit 2,000 contracts as one Message Batches API job each night. Last night, 46 requests failed: 41 with a "prompt is too long" error because they exceed the context window, all of them contracts over 300 pages, and 5 with transient server errors. The other 1,954 results are fine and already stored. The extracted data feeds a report that is assembled the next afternoon. What is the best way to handle the failures?',
    options: [
      "Resubmit all 2,000 contracts in a new batch, so that every result in the report comes from one consistent run.",
      "Resubmit the 46 failed contracts unchanged in a new batch, since occasional errors usually pass on a second attempt.",
      "Match the failures by custom_id and resubmit only those, sending the long contracts in smaller parts and the other five unchanged.",
      "Move every contract over 300 pages to synchronous API calls from now on, and keep the batch API for all shorter contracts.",
    ],
    correct: [2],
    explanation:
      "Each batch request carries a custom_id, so failed results can be matched to their documents and only those resubmitted. The two failure types need different treatment: the oversized contracts will fail again unless they are split into parts that fit, while the transient errors can simply be retried. Resubmitting everything wastes cost, and resending the long contracts unchanged repeats the same error.",
    optionExplanations: [
      "Rerunning 1,954 successful requests doubles the cost without improving any result.",
      "The transient errors may pass on retry, but the oversized contracts will fail again for the same reason.",
      "Matching failures by custom_id and fixing the cause per type resubmits only what failed, in a form that can succeed.",
      "Synchronous calls have the same context window limit, so the long contracts would still fail unless they are split.",
    ],
    source: examGuideSource(
      "4.5",
      "resubmitting only failed documents (identified by custom_id) with appropriate modifications",
    ),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote:
          "Batch results can be returned in any order, and might not match the ordering of requests when the batch was created.",
      },
      {
        label: "Claude API docs: Context windows",
        url: "https://platform.claude.com/docs/en/build-with-claude/context-windows.md",
        quote:
          'If the input alone already exceeds the model\'s context window, the API returns a 400 invalid_request_error ("prompt is too long") on every model.',
      },
    ],
  },
  {
    id: "core-d4-013",
    domain: "D4",
    objectives: ["O22"],
    scenario: "s5",
    question:
      "On large pull requests, your CI review produces about 40 findings, but the two senior reviewers can triage only about ten per pull request. Posting everything leads to ignored comments; posting nothing loses real bugs. The team has 300 past findings that reviewers already labeled as valid or invalid, and CI cost per pull request may grow by at most 10%. How should you decide which findings are posted directly and which go to human triage?",
    options: [
      "Use the 300 labeled findings to choose a severity cutoff, and post only findings above it while dropping the rest without review.",
      "Have a second, independent Claude instance re-review the code behind each finding, and post only findings that both instances confirm.",
      'Add "only report findings you are highly confident about" to the prompt, so that fewer and better findings are produced.',
      "Have Claude add a confidence rating to each finding in its review output, set thresholds on the labeled findings, and send uncertain ones to triage.",
    ],
    correct: [3],
    explanation:
      "The goal is to send scarce reviewer time to the findings that need it. When Claude reports its confidence for each finding as part of its review output, the team gets a routing signal at almost no extra cost, and the 300 labeled findings let it choose thresholds that match actual accuracy: confident findings are posted, uncertain ones go to triage. Re-reviewing the code behind 40 findings with a second instance would add a large share of a second review, far beyond the 10% budget.",
    optionExplanations: [
      "A severity cutoff tuned on labeled data still ranks importance, not correctness, and silently drops findings that may be real bugs.",
      "An independent re-review can catch issues, but re-examining the code behind 40 findings per pull request breaks the 10% cost limit.",
      "General instructions like this do not improve precision and give no basis for routing.",
      "Confidence ratings calibrated on labeled findings route each finding by its likely accuracy, at little extra cost.",
    ],
    source: examGuideSource(
      "4.6",
      "Running verification passes where the model self-reports confidence alongside each finding",
    ),
  },
  {
    id: "core-d4-014",
    domain: "D4",
    objectives: ["O30"],
    scenario: "s5",
    question:
      'Developers dismiss 40% of your CI review findings, and the dismissals are spread across all categories: bugs, security and API contracts alike. Reviewers keep saying that "the same kinds of false alarms come back every week", but nobody can say which ones or how often. Each finding contains a location, a message and a severity. You want data to improve the prompt systematically. What should you add?',
    options: [
      "A tag on every finding naming the rule or code shape that produced it, so that dismissed findings can be grouped by it.",
      "A required comment field for developers, explaining in their own words why they dismissed each finding they reject.",
      "A temporary switch that disables the category with the most dismissals until better criteria for it have been written.",
      "A limit of five findings per pull request, so that developers see fewer comments while the prompt is being improved.",
    ],
    correct: [0],
    explanation:
      "To improve the prompt, the team needs to know what kind of code or check produces the findings developers reject. Recording that trigger with every finding turns dismissals into data that can be grouped and counted, so the recurring false alarms become visible and can be addressed with explicit criteria or examples. Disabling a category does not help when the noise is spread across all categories.",
    optionExplanations: [
      "Recording what triggered each finding makes dismissal patterns measurable, which is the basis for systematic prompt improvement.",
      "Free-text reasons add work for developers, are often skipped, and are hard to aggregate into patterns.",
      "Disabling a category helps when the noise sits in one category; here it is spread across all of them.",
      "A cap reduces annoyance but produces no information about which kinds of findings cause the noise.",
    ],
    source: examGuideSource("4.4", "Adding detected_pattern fields to structured findings"),
  },
  {
    id: "core-d4-015",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s6",
    question:
      "You need to extract key terms from 50,000 archived contracts with the Message Batches API. The extraction prompt is a first draft that has not been tested, and for audit reasons every contract must be processed with the same prompt version. In a similar project last year, about 30% of results failed validation, and documents had to be resubmitted up to three times, which tripled the cost and delayed delivery by two weeks. How should you run this job?",
    options: [
      "Submit all 50,000 contracts at once, then resubmit the failed ones by custom_id with an improved prompt until all of them pass.",
      "Split the job into ten batches of 5,000 contracts, and adjust the prompt between batches based on the failures of the previous one.",
      "Test and refine the prompt on a few hundred representative contracts first, then submit the full set as a batch.",
      "Use the synchronous API for all 50,000 contracts instead, so that failures become visible immediately and can be fixed right away.",
    ],
    correct: [2],
    explanation:
      "An untested prompt applied to 50,000 documents multiplies every weakness by the size of the batch. Refining it first on a small, representative sample, where results come back quickly and cheaply, raises the first-pass success rate before the big run, and the whole set is then processed with one final prompt version. Handling failures by custom_id remains useful for the few remaining errors, but it should not be the main way of finding prompt problems.",
    optionExplanations: [
      "Resubmitting by custom_id handles remaining failures well, but here it repeats last year's costly cycle and mixes prompt versions.",
      "Adjusting between batches improves later batches, but contracts end up processed with different prompt versions, which the audit rules out.",
      "Refining on a representative sample first maximizes first-pass success, and the full run uses a single prompt version.",
      "Synchronous calls cost about twice as much and still apply the untested prompt to every document.",
    ],
    source: examGuideSource(
      "4.5",
      "Using prompt refinement on a sample set before batch-processing large volumes",
    ),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote: "Dry run a single request shape with the Messages API to avoid validation errors.",
      },
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote: "All usage is charged at 50 percent of the standard API prices.",
      },
    ],
  },
  {
    id: "core-d4-016",
    domain: "D4",
    objectives: ["O25"],
    scenario: "s6",
    question:
      'Your extraction service asks Claude to "respond only with JSON matching this schema" and starts the assistant turn with an opening brace. About 2% of responses still fail downstream, usually because a required field is missing or a number comes back as a string. Downstream systems need output that always matches the schema, and the team plans to upgrade to a newer model next quarter. What should you switch to?',
    options: [
      "Keep the prompt approach, but add three complete example responses to the prompt and retry every response that fails validation.",
      "Keep the prompt approach, validate each response with a JSON parser, and silently drop the responses that fail validation.",
      "Keep starting the assistant turn with an opening brace, but lower the temperature so that the output becomes more consistent.",
      "Define an extraction tool whose input schema is the target JSON schema, ideally with strict mode, and read the tool call's input.",
    ],
    correct: [3],
    explanation:
      "Prompt-based formatting and a prefilled opening brace only make valid output likely; they cannot guarantee schema compliance, which explains the 2% failures. Defining the target structure as a tool's input schema makes Claude return it as a tool call, and strict mode constrains the output to the schema, so missing fields and wrong types no longer occur. Note: the current docs also state that prefilled responses on the last assistant turn are no longer supported on newer models and return a 400 error.",
    optionExplanations: [
      "Examples and retries reduce failures but keep a method that cannot guarantee compliance, at the cost of extra calls.",
      "Dropping invalid responses hides the failures but loses data, which downstream systems cannot accept.",
      "Temperature does not enforce a schema, and the prefill approach will stop working on newer models.",
      "Tool use with a JSON schema, ideally strict, is the most reliable way to get schema-compliant structured output.",
    ],
    source: examGuideSource(
      "4.3",
      "Tool use (tool_use) with JSON schemas as the most reliable approach for guaranteed schema-compliant structured output",
    ),
    docs: [
      {
        label: "Claude API docs: Strict tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md",
        quote:
          "Setting strict: true on a tool definition guarantees Claude's tool inputs match your JSON Schema",
      },
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "prefilled responses (providing a partial assistant message for Claude to continue from) on the last assistant turn are no longer supported",
      },
    ],
  },
  {
    id: "core-d4-017",
    domain: "D4",
    objectives: ["O24"],
    scenario: "s5",
    question:
      "Your CI review uses one prompt that asks for security issues, business-logic errors and API-design problems, with a few examples of each. Since API-design examples were added last month, accepted API findings rose by 40%, and the team wants to keep that gain. A security audit, however, found that the review now misses about twice as many injection flaws as before; the other categories look unchanged. How should the review be restructured?",
    options: [
      "Remove the API-design examples again, since they appear to have pushed the security findings out of the single prompt.",
      "Run separate review passes, one per concern, each with its own focused prompt and examples, and merge their findings.",
      "Keep one prompt, but list security first and mark it as the most important category for the reviewer.",
      "Ask for twice as many findings per review, so that security issues have more room among the other categories.",
    ],
    correct: [1],
    explanation:
      "In a single prompt, the concerns compete for the model's attention, so adding weight to one category reduced recall in another. Separate passes give each concern a focused prompt with matching examples, so the API-design gain can be kept without costing security findings, and the results are merged afterwards. Note: the guide's multi-pass principle is phrased for splitting large reviews by file; the score-report objective applies the same idea to separating concerns.",
    optionExplanations: [
      "This brings security recall back but gives up the API-design gain that the team wants to keep.",
      "Focused passes per concern avoid competition inside one prompt, so each category can be improved independently.",
      "Reordering shifts attention toward security but keeps all concerns competing in one pass.",
      "More findings per review adds noise across all categories instead of improving focus.",
    ],
    source: examGuideSource(
      "4.6",
      "Multi-pass review: splitting large reviews into per-file local analysis passes plus cross-file integration passes to avoid attention dilution",
    ),
  },
  {
    id: "core-d4-018",
    domain: "D4",
    objectives: ["O28"],
    scenario: "s5",
    question:
      'For large pull requests, your review returns all findings for 60 files in one structured tool call. On the biggest PRs, the response stops with stop_reason "max_tokens" in the middle of the findings array, so the JSON is incomplete and the pipeline drops the whole review. Raising max_tokens helped until the next, even larger PR. What is the most robust fix?',
    options: [
      "Raise max_tokens to the highest value the model allows, so that even very large pull requests fit into a single response.",
      "Ask Claude to keep each finding to one short sentence, so that more findings fit into the same output budget.",
      "Review in smaller scoped calls, per file or group of files plus one cross-file pass, and merge the findings in code.",
      "Retry the same request whenever the response is truncated, since output length varies from one attempt to the next.",
    ],
    correct: [2],
    explanation:
      "The output of one call grows with the size of the pull request, so any fixed limit will eventually be exceeded, as the last PR showed. Splitting the review into smaller scoped calls keeps each response well within the output limit, a separate cross-file pass keeps issues that span files, and merging the structured results in code produces the complete set of findings.",
    optionExplanations: [
      "A higher ceiling postpones the failure to a larger PR and makes each response slower and costlier.",
      "Shorter findings lose useful detail and only move the point at which truncation happens.",
      "Scoped calls keep each output bounded, the cross-file pass keeps wider issues, and merging restores the full result.",
      "The same request produces output of roughly the same size, so retries keep failing.",
    ],
    source: examGuideSource(
      "4.6",
      "Splitting large multi-file reviews into focused per-file passes for local issues plus separate integration passes for cross-file data flow analysis",
    ),
    docs: [
      {
        label: "Agent SDK docs: Agent loop",
        url: "https://code.claude.com/docs/en/agent-sdk/agent-loop.md",
        quote:
          "Common values are end_turn (model finished normally), max_tokens (hit the output token limit), and refusal (the model declined the request).",
      },
    ],
  },
  {
    id: "core-d4-019",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      'Your extraction tool returns schema-valid output for supplier invoices from 14 countries, but matching in the ERP system, which runs the next day, fails for 9% of them. The failing values are valid strings in different shapes: dates such as "03.04.2026", "4/3/26" and "2026-04-03", amounts written as "1.234,50" or "1,234.50", and country names in three languages. The budget allows no extra model calls per invoice. What is the most effective fix?',
    options: [
      "Add rules to the prompt for how to normalize dates, amounts and country names, alongside the existing schema.",
      "Add enum constraints for the country field only, since country names cause the most visible matching failures.",
      "Add a validation-retry loop that sends any value that fails ERP matching back to the model with the error.",
      "Add a free-text format_hint field next to each value, so that the ERP team can interpret every format themselves.",
    ],
    correct: [0],
    explanation:
      "A schema guarantees the structure of the output, but not that values follow one format when the sources differ. Normalization rules in the prompt, such as ISO dates, decimal amounts with a point and ISO country codes, tell the model how to convert what it reads, within the same call. For dates like 4/3/26 the rules also need the day-month order per supplier country. Retries could fix format errors, but they need extra calls and the matching runs a day later.",
    optionExplanations: [
      "Normalization rules next to the schema turn varied source formats into one consistent format within the same call.",
      "Enums can standardize countries, but dates and amounts, which cause most failures, stay inconsistent.",
      "Retries with feedback can fix format errors, but they need extra model calls, and the ERP matching runs only the next day.",
      "A format hint shifts the interpretation to every consumer and keeps the ambiguity, such as day versus month.",
    ],
    source: examGuideSource(
      "4.3",
      "Including format normalization rules in prompts alongside strict output schemas to handle inconsistent source formatting",
    ),
  },
  {
    id: "core-d4-020",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s6",
    question:
      "Your contract extraction pulls clauses from scanned agreements. Typed clauses are extracted correctly 97% of the time, but handwritten margin notes, about 5% of extracted items, are wrong in more than half of the cases. Legal reviewers have started to double-check every extracted clause, including the typed ones, which removes most of the time savings. The model's confidence scores have not yet been validated against labeled data. What should you change first?",
    options: [
      "Route every extracted item below 0.9 confidence to human review, so that uncertain clauses are always checked by a person.",
      "Keep extracting the margin notes, but add a warning to every report that handwritten content may be inaccurate.",
      "Ask the model to be especially careful with handwritten text and to double-check each margin note it extracts.",
      "Define explicitly that handwritten margin notes are excluded from extraction and only flagged for a person to read.",
    ],
    correct: [3],
    explanation:
      "One unreliable category is undermining trust in the reliable ones, so reviewers now check everything. Explicit criteria that exclude handwritten margin notes from extraction, and only flag them for a person, remove the source of most errors while keeping the accurate typed clauses; the category can return once its accuracy improves. Reviewers can then trust the typed results again and spend their time on the few flagged notes.",
    optionExplanations: [
      "Confidence-based routing needs scores validated against labeled data, which do not exist yet, and it keeps the unreliable category in the output.",
      "A general warning keeps the wrong extractions in the results and does not help reviewers trust the typed clauses.",
      "A request to be careful does not change how reliably handwriting is read.",
      "Excluding the unreliable category and flagging it restores trust in the reliable output.",
    ],
    source: examGuideSource(
      "4.1",
      "The impact of false positive rates on developer trust: high false positive categories undermine confidence in accurate categories",
    ),
  },
  {
    id: "core-d4-021",
    domain: "D4",
    objectives: ["O25"],
    scenario: "s6",
    question:
      "Which approach guarantees that your extracted fields match the JSON schema, including required fields and types?",
    options: [
      'A prompt saying "respond only with valid JSON".',
      "Prefilling the reply with an opening brace.",
      "Setting the temperature to 0 for all requests.",
      "A tool with that schema as input, in strict mode.",
    ],
    correct: [3],
    explanation:
      "Instructions, a prefilled brace or a low temperature make valid JSON more likely, but none of them constrains what the model can produce. Defining the schema as a tool's input and enabling strict mode constrains the tool input to schema-valid values, so required fields and types are guaranteed whenever the model calls the tool. Note: prefilled responses are no longer supported on newer models.",
    optionExplanations: [
      "An instruction raises the chance of valid JSON but cannot guarantee required fields or types.",
      "A prefill nudges the format but does not enforce the schema, and newer models reject it.",
      "Temperature makes output more repeatable, not schema-compliant.",
      "Tool use with a strict schema constrains the tool input to the schema.",
    ],
    source: examGuideSource(
      "4.3",
      "Defining extraction tools with JSON schemas as input parameters and extracting structured data from the tool_use response",
    ),
    docs: [
      {
        label: "Claude API docs: Strict tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md",
        quote:
          "Setting strict: true on a tool definition guarantees Claude's tool inputs match your JSON Schema",
      },
    ],
  },
  {
    id: "core-d4-022",
    domain: "D4",
    objectives: ["O27"],
    scenario: "s6",
    question:
      'Your intake pipeline sends each scanned delivery note with two tools: extract_delivery_note and lookup_vendor, which should only be used after extraction. With automatic tool choice, about 4% of responses are text such as "This scan is too blurry to read", and the pipeline crashes because it expects a tool call. Unreadable scans must reach a human queue, and the pipeline runs on a model that supports forced tool use. What is the best fix?',
    options: [
      'Set tool_choice to "any", so that every response contains a tool call, and route unreadable scans based on whichever tool was called.',
      'Force extract_delivery_note through tool_choice, and add a status field such as "ok" or "unreadable" with the content fields nullable.',
      "Keep automatic tool choice, and add an instruction that the model must never answer in text, even when a scan cannot be read.",
      "Force extract_delivery_note through tool_choice and keep all of its content fields required, so the record is always complete.",
    ],
    correct: [1],
    explanation:
      'With automatic tool choice, the model may answer in text, which breaks a pipeline that expects structured output. Forcing the extraction tool guarantees a tool call, and a status field with nullable content fields gives the model a structured way to report an unreadable scan without inventing values, which the pipeline can route to the human queue. "any" would also force a call, but the model could pick lookup_vendor first. Note: the current API docs say some newer models reject forced tool choice; there, use automatic choice with strict tool use or structured outputs.',
    optionExplanations: [
      '"any" forces a tool call but leaves the choice of tool open, so lookup_vendor could come first and unreadable scans have no defined signal.',
      'Forcing the extraction tool guarantees structured output, and the status field turns "unreadable" into data the pipeline can route.',
      "An instruction with automatic choice cannot guarantee a tool call, and the model then has no proper way to report an unreadable scan.",
      "Forcing the call is right, but required fields on an unreadable scan push the model to invent values instead of reporting the problem.",
    ],
    source: examGuideSource(
      "4.3",
      'The distinction between tool_choice: "auto" (model may return text instead of calling a tool)',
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
    id: "core-d4-023",
    domain: "D4",
    objectives: ["O30"],
    scenario: "s5",
    question:
      "Your CI review, which runs claude -p on every pull request, keeps flagging two patterns the team uses on purpose: raw SQL in migration files and broad exception handlers in the job runner's top-level loop. Developers dismiss these comments on almost every pull request, about 30% of all findings, and have started to skim the rest. Both patterns are documented in an architecture decision record that the review never sees. What should you change?",
    options: [
      "Add the two accepted patterns to the project CLAUDE.md, with a short example of each and when they are acceptable, so every review applies them.",
      "Ask developers to add a note to each pull request explaining which patterns are intentional, so that the review can take them into account.",
      "Switch off the categories for SQL usage and exception handling entirely, so that these comments no longer appear in any review.",
      "Raise the confidence threshold for posting findings, so that fewer of the borderline comments reach the pull requests.",
    ],
    correct: [0],
    explanation:
      "The review flags these patterns because nothing tells it they are accepted here. Documenting the accepted patterns, with examples and the conditions under which they are fine, in the CLAUDE.md that every review loads gives the reviewer persistent project context, so the false positives disappear while real SQL or exception problems elsewhere are still reported.",
    optionExplanations: [
      "Persistent project context with examples removes the known false positives in every review.",
      "Notes per pull request rely on every author remembering them and do not persist across reviews.",
      "Switching off whole categories also hides genuine SQL and exception-handling problems.",
      "A threshold is not tied to these patterns, so they may still appear while some real findings are suppressed.",
    ],
    source: examGuideSource(
      "4.2",
      "Providing few-shot examples distinguishing acceptable code patterns from genuine issues to reduce false positives while enabling generalization",
    ),
  },
  {
    id: "core-d4-024",
    domain: "D4",
    objectives: [],
    scenario: "s5",
    question:
      'Your CI review assigns each finding one of three severities, and only critical findings block the merge. The prompt defines them as "critical: serious problems; major: important problems; minor: small issues." The same unvalidated redirect parameter was rated critical in one pull request and minor in another, and developers now argue about blocks instead of fixing them. What change would make the ratings most consistent?',
    options: [
      "Have the model report a confidence score for each finding, and treat only findings with a confidence above 0.9 as critical.",
      "Run the review three times for each pull request and assign each finding the severity that most of the runs gave it.",
      "Rewrite each level's definition around the conditions that place a finding there, each illustrated with a short snippet of a typical case.",
      'Add the instruction "When unsure between two levels, choose the lower severity" to the prompt.',
    ],
    correct: [2],
    explanation:
      'Words like "serious" and "important" leave the boundary between levels to the model\'s judgment in each run, so the same issue lands on different sides of it. Concrete criteria plus a short code sample per level show where the boundaries lie, which makes classification repeatable. Confidence measures how sure the model is that a finding is real, not how severe it is, and majority voting repeats the same vague definitions three times.',
    optionExplanations: [
      "Confidence describes certainty, not severity, so it does not fix the vague definitions.",
      "Voting smooths random variation at triple cost, but the boundaries stay undefined.",
      "Specific criteria with concrete samples per level make the boundaries clear and the ratings consistent.",
      "A tie-break rule shifts doubtful cases in one direction, but the boundaries between levels stay as vague as before.",
    ],
    source: examGuideSource(
      "4.1",
      "Defining explicit severity criteria with concrete code examples for each severity level to achieve consistent classification",
    ),
  },
  {
    id: "core-d4-025",
    domain: "D4",
    objectives: [],
    scenario: "s5",
    question:
      "Your triage bot posts a summary comment on each new bug report through an existing integration that accepts only free text, and the team wants no extra code between the model and that integration. The prompt describes the format in detail: affected component, user impact, reproduction steps and a workaround. Still, about a third of comments omit the reproduction steps or the workaround, and some merge two reports into one paragraph. How can you make the comments consistent?",
    options: [
      "Define a JSON schema for the summary and have the model return each summary through a tool call with that schema.",
      "Add three sample comments to the prompt, each summarizing a single bug report in exactly the required layout.",
      "Expand the format description with a separate paragraph that explains each required element and why it matters.",
      "Ask the model to compare its comment with the format description and correct it before it finishes the response.",
    ],
    correct: [1],
    explanation:
      "When detailed instructions still produce varied output, showing the target is more effective than describing it again. A few sample comments that each cover one report with every element in place give the model a concrete pattern to follow. A JSON schema would need code to turn the output into text, which the team rules out, and a longer description or a self-check against the same description repeats what already fails.",
    optionExplanations: [
      "A schema would work, but turning tool output into comments needs the extra code the team does not want.",
      "Sample comments in the required layout are the most effective way to get consistent format.",
      "More description of the same format is what has already proven unreliable.",
      "A self-check against the same description relies on the instructions that are already followed inconsistently.",
    ],
    source: examGuideSource(
      "4.2",
      "Including few-shot examples that demonstrate specific desired output format (location, issue, severity, suggested fix) to achieve consistency",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure.",
      },
    ],
  },
  {
    id: "core-d4-026",
    domain: "D4",
    objectives: [],
    scenario: "s6",
    question:
      "Your invoice extraction validates each result: line items must add up to the subtotal, and VAT must appear in the tax field, not among the line items. When validation fails, the pipeline sends the identical request again, up to three times, and only 18% of these retries pass. A sample shows that the needed values are present in every failed invoice. How should the retry work?",
    options: [
      "Retry with the invoice, the model's previous output and the exact checks that failed, and ask the model to fix those points.",
      "Enable strict mode on the extraction tool's schema, so that every retry is guaranteed to return a valid result.",
      "Raise the temperature on each retry, so that the model produces a different extraction instead of repeating its mistake.",
      "Send every invoice that still fails after two retries straight to human review, since its values are evidently hard to extract.",
    ],
    correct: [0],
    explanation:
      "An identical retry gives the model no hint about what was wrong, so it tends to repeat the error. Sending the source, the failed output and the specific failed checks lets it correct exactly those points, and it can succeed because the values are in the document. Strict mode guarantees the schema, not that sums match or values sit in the right field, and more randomness is not a correction.",
    optionExplanations: [
      "Specific error feedback with the original document and output gives the model what it needs to self-correct.",
      "Strict schemas prevent format errors, but these are semantic errors that a valid schema does not catch.",
      "Higher temperature changes the output randomly rather than fixing the identified problems.",
      "Human review is for information that is missing; here the values are present and a guided retry can work.",
    ],
    source: examGuideSource(
      "4.4",
      "Retry-with-error-feedback: appending specific validation errors to the prompt on retry to guide the model toward correction",
    ),
  },
  {
    id: "core-d4-027",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s6",
    question:
      'To halve costs, your team moves its overnight supplier-risk assessment to the Message Batches API. During each assessment, the model calls your own tool get_payment_history, which queries an internal database, usually two or three times per supplier. In the first batch, most results end with stop_reason "tool_use" and contain no assessment. The batch is submitted at 11 p.m., results are needed by 8 a.m., and each supplier\'s payment history is small. What should you change?',
    options: [
      "Submit the results of the requested tool calls as a new batch, and repeat this until every supplier's assessment is complete.",
      "Increase max_tokens for the batch requests, so that the model has room to finish its assessment within a single response.",
      "Fetch each supplier's payment history before submitting and include it in the request, so that no tool call is needed during processing.",
      "Move the assessment back to the synchronous API, since the Message Batches API cannot be used for workloads that involve any tools.",
    ],
    correct: [2],
    explanation:
      "A batch request cannot pause, wait for your code to run a tool and continue, so the model stops at its first tool request. Because the data is small and known in advance, loading it up front removes the need for tool calls and keeps the batch savings. Chaining batches cannot guarantee the deadline, since each round may take up to 24 hours. Note: the current docs say server-side tools such as web search do run inside batch requests; tools that your own code executes still need a new request.",
    optionExplanations: [
      "Each extra round may take up to 24 hours, so two or three rounds cannot guarantee the 8 a.m. deadline.",
      "The responses stop to request a tool, not because they run out of tokens.",
      "Supplying the data in the request removes the tool round trips and keeps the batch discount.",
      "Giving up the batch discount is unnecessary when the tool calls can be avoided, and some tools do work in batches.",
    ],
    source: examGuideSource(
      "4.5",
      "The batch API does not support multi-turn tool calling within a single request (cannot execute tools mid-request and return results)",
    ),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote:
          "The batch worker runs the same server-side agentic loop as the synchronous Messages API.",
      },
    ],
  },
  {
    id: "core-d4-028",
    domain: "D4",
    objectives: ["O25"],
    scenario: "s6",
    question:
      'Your extraction pipeline produces two outputs from each batch of purchase orders: a weekly summary in Markdown that managers read in an email, and one record per order that is loaded into the ERP system, which rejects any record with a missing required field or a wrong type. Rejected records currently need manual rework. Both outputs come from prompt instructions such as "respond in this format". Which approach fits best?',
    options: [
      "Keep prompt-based formatting for both outputs, and add more detailed format instructions and an example of a valid ERP record.",
      "Keep prompt-based formatting for the summary, and produce the ERP records through a tool whose input schema matches the ERP's requirements.",
      "Produce both the summary and the ERP records through tools with JSON schemas, so that every output follows a schema.",
      "Keep prompt-based JSON for the ERP records, and add a parser that drops every record that fails validation against the ERP schema.",
    ],
    correct: [1],
    explanation:
      "The right method depends on how strict the consumer is. The ERP rejects anything off-schema, so the records need tool use with a JSON schema, the most reliable way to get schema-compliant output. The summary is read by people, for whom small format variations do not matter, so prompt instructions suffice there. Putting the summary into a schema adds effort without benefit, and dropping invalid records loses orders instead of preventing the errors.",
    optionExplanations: [
      "Better instructions reduce errors but cannot guarantee the compliance the ERP requires.",
      "Each output gets the method its consumer needs: a schema for the strict ERP, prompt formatting for human readers.",
      "A schema for a human-read summary adds effort without a benefit.",
      "Dropping invalid records loses orders rather than preventing invalid output.",
    ],
    source: examGuideSource(
      "4.3",
      "Tool use (tool_use) with JSON schemas as the most reliable approach for guaranteed schema-compliant structured output, eliminating JSON syntax errors",
    ),
  },
  {
    id: "core-d4-029",
    domain: "D4",
    objectives: ["O26"],
    scenario: "s6",
    question:
      'Your supplier onboarding extraction has a nullable field vat_id, and the model returns null whenever a registration form shows no VAT ID. Downstream, a null always triggers an email asking the supplier for the missing number. About a third of these emails go to small businesses that had ticked "VAT exempt" on the form, and they complain. Finance must be able to tell exempt suppliers from forms that simply lack the number. What should you change in the schema?',
    options: [
      "Add a vat_status enum with values such as provided, exempt and not_stated, and keep vat_id nullable for the number itself.",
      'Have the model write the text "EXEMPT" into vat_id for exempt suppliers, so that the downstream system can recognize them.',
      "Keep vat_id nullable and have the model explain in its reply text why it returned null for that supplier.",
      "Add a free-text notes field in which the model can describe anything unusual about the supplier's VAT situation.",
    ],
    correct: [0],
    explanation:
      "A single nullable field can say that no number was found, but not why. An enum that separates exempt suppliers from forms without a number gives downstream systems an explicit, machine-readable reason, while vat_id stays null when there is no number. A marker string mixes a status into a field meant for IDs, an explanation outside the record never reaches the downstream logic, and free text cannot be processed reliably.",
    optionExplanations: [
      "An explicit status enum separates exempt from missing while vat_id keeps holding only real numbers.",
      "A marker string puts a status into a field meant for VAT IDs and invites inconsistent spellings.",
      "An explanation in free reply text is not part of the record that downstream systems process.",
      "Free text describes the case but gives downstream systems nothing reliable to branch on.",
    ],
    source: examGuideSource(
      "4.3",
      'Adding enum values like "unclear" for ambiguous cases and "other" + detail fields for extensible categorization',
    ),
  },
  {
    id: "core-d4-030",
    domain: "D4",
    objectives: ["O27"],
    scenario: "s1",
    question:
      'To stop occasional text-only replies in an extraction step, a teammate set tool_choice to "any" for every request of your support chat agent, which runs on a model that supports forced tool use. Since then, customers who write "Thanks, that\'s all!" get an order lookup instead of a goodbye. What is the best fix?',
    options: [
      "Use automatic tool choice for chat turns, and require a tool only for the extraction request.",
      'Add an end_conversation tool, so that "any" always has a fitting tool to call.',
      'Keep "any" and tell the model in the system prompt when not to look up orders.',
      'Set tool_choice to "none" for every chat turn, so the agent answers in text.',
    ],
    correct: [0],
    explanation:
      '"any" guarantees a tool call, which suits a step whose output must be structured, but chat turns sometimes need a plain text answer. Requiring a tool only where structured output is needed and leaving the conversation on automatic tool choice gives each step what it needs. An extra tool for goodbyes or a prompt rule works around a setting that is wrong for chat, and "none" blocks the lookups chat turns need. Note: the current docs state that Claude Opus 5.5, Sonnet 5.5 and Fable 5.1 reject "any" and forced tool choice with a 400 error and recommend automatic tool choice with strict tool use instead.',
    optionExplanations: [
      "Scoping the tool requirement to the extraction step lets chat turns answer in text again.",
      "A goodbye tool works around the setting instead of using it only where it belongs.",
      'With "any", the model must still call some tool, whatever the prompt says.',
      '"none" restores text replies but also blocks the lookups that chat turns legitimately need.',
    ],
    source: examGuideSource(
      "4.3",
      'The distinction between tool_choice: "auto" (model may return text instead of calling a tool), "any" (model must call a tool but can choose which), and forced tool selection (model must call a specific named tool)',
    ),
  },
  {
    id: "core-d4-031",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s6",
    question:
      "Your weekly compliance report must be ready by Monday 9 a.m. The 30,000 documents it covers become available on Friday at 6 p.m., and the team wants to halve the extraction cost. A colleague objects that the Message Batches API gives no latency guarantee and proposes the synchronous API to be safe. When and how should you run the extraction?",
    options: [
      "Run it synchronously on Monday at 5 a.m., so that the results are as fresh as possible when the report is assembled at 9 a.m.",
      "Run it synchronously on Friday evening, since a compliance deadline cannot depend on an API without a guaranteed processing time.",
      "Submit it as a Message Batch on Friday evening, right after the documents become available.",
      "Submit it as a Message Batch on Sunday at 11 p.m., so that the run is close to the report date.",
    ],
    correct: [2],
    explanation:
      "The batch window is at most 24 hours, and Friday 6 p.m. to Monday 9 a.m. is more than twice that, so even the worst case meets the deadline while saving half the cost; requests that expire unprocessed after 24 hours can still be resubmitted on Saturday evening. The lack of a faster guarantee matters only when the window is shorter than 24 hours. Submitting on Sunday night relies on the typical case rather than the guaranteed one, and synchronous processing pays full price without need.",
    optionExplanations: [
      "Synchronous processing pays full price, and a 5 a.m. start leaves little margin.",
      "The 63-hour window easily covers the 24-hour maximum, so the safety argument does not hold.",
      "A Friday batch meets the deadline even in the worst case and halves the cost.",
      "Ten hours before the deadline is shorter than the 24-hour maximum, so the deadline is not guaranteed.",
    ],
    source: examGuideSource(
      "4.5",
      "The Message Batches API: 50% cost savings, up to 24-hour processing window, no guaranteed latency SLA",
    ),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote:
          "The system processes each batch as fast as possible, with most batches completing within 1 hour.",
      },
    ],
  },
  {
    id: "core-d4-032",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s6",
    question:
      'Your pipeline extracts risk factors from earnings-call transcripts for an investor dashboard. Analysts complain that 30% of the extracted risks are speculation from analysts\' questions or the model\'s own inferences, such as "rising rates may hurt demand", rather than risks the company\'s management actually named. The prompt says "Extract all relevant risks." What change improves precision most?',
    options: [
      "Ask the model to add a confidence score to each risk, and drop every risk that scores below 0.7.",
      "Tell the model to be conservative and report only the most important risks it finds in each transcript.",
      "Run a second call that checks each extracted risk against the transcript and removes risks that do not appear in it.",
      "Define that only risks named by management count, exclude analyst questions and inferences, and show an example of each.",
    ],
    correct: [3],
    explanation:
      '"All relevant risks" gives the model no boundary, so it includes analysts\' speculation and its own reasoning. Stating exactly what counts and what does not, with an example of each, removes the categories where the extraction goes wrong. Confidence scores and "be conservative" do not define the boundary, and a check against the transcript keeps analyst speculation, which does appear in the transcript.',
    optionExplanations: [
      "Confidence filtering does not tell the model that analyst speculation is out of scope.",
      "A general call for caution does not define what counts as a reportable risk.",
      "Analyst questions are in the transcript, so a check against it would keep them.",
      "Explicit inclusion and exclusion criteria with examples target exactly the categories that cause errors.",
    ],
    source: examGuideSource(
      "4.1",
      'The importance of explicit criteria over vague instructions (e.g., "flag comments only when claimed behavior contradicts actual code behavior" vs "check that comments are accurate")',
    ),
  },
  {
    id: "core-d4-033",
    domain: "D4",
    objectives: ["O24"],
    scenario: "s5",
    question:
      "One CI review prompt covers security, business logic and API design, with examples for each. After you added five security examples, security recall rose from 70% to 91%, but business-logic recall fell from 88% to 74%; API-design findings stayed stable at 85%. Business logic must get back above 85%, security must stay above 90%, and the review's per-PR cost may at most double; each pass costs roughly as much as today's single review. What should you do?",
    options: [
      "Run three separate passes, one per concern, each with its own focused prompt and examples, and merge their findings.",
      "Give business logic its own pass with its own examples, and keep security and API design together in the existing pass.",
      "Remove two of the five new security examples, so that the prompt finds a balance between security and business-logic recall.",
      "Keep one pass, and add five business-logic examples so that both concerns are represented as strongly as each other.",
    ],
    correct: [1],
    explanation:
      "The concerns compete for attention in one prompt, so the dropped concern needs a pass of its own. Three passes would triple the cost, which the budget rules out, while two passes stay within it: business logic gets a focused pass and recovers, and the pass that keeps security still contains the examples that lifted it. Trimming examples gives back part of the security gain, and adding more examples to the shared prompt continues the same competition.",
    optionExplanations: [
      "Three passes would separate all concerns, but they triple the cost, beyond the allowed doubling.",
      "Two passes isolate the concern that suffered and stay within the cost limit.",
      "Fewer security examples trade one recall against the other instead of removing the competition.",
      "More examples in the same prompt keep the concerns competing and may push another one down.",
    ],
    source: examGuideSource(
      "4.6",
      "Multi-pass review: splitting large reviews into per-file local analysis passes plus cross-file integration passes to avoid attention dilution and contradictory findings",
    ),
  },
  {
    id: "core-d4-034",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      'Your invoice extraction uses a tool with a strict schema in which invoice_date must be an ISO 8601 date. Every output is valid, yet an audit finds wrong dates in 8% of invoices: "03/04/2025" from a German supplier became 2025-03-04 instead of 2025-04-03. The supplier\'s country is known for every invoice, and a few invoices mix both conventions within the same document. What change addresses this best?',
    options: [
      "Tighten the schema with a regular expression for ISO 8601 dates, so that the model can only return correctly formatted values.",
      "Add three examples to the prompt that show slash-separated dates from European suppliers converted correctly to ISO 8601.",
      "Run every extracted date through a date-parsing library after extraction, so that the format is normalized in code.",
      "Add prompt rules to read ambiguous dates by the supplier's country convention and to flag invoices that mix both conventions.",
    ],
    correct: [3],
    explanation:
      "The schema already guarantees a valid format; the error is in how ambiguous source values are interpreted, which a schema cannot catch. Normalization rules that tie the reading to the supplier's country, and route documents with mixed conventions to review, address exactly that. Examples help but give no rule for invoices that mix both conventions, and a parser after extraction sees only the already converted ISO date, so it cannot recover the original day and month.",
    optionExplanations: [
      "The output is already valid ISO 8601; a stricter pattern does not fix a swapped day and month.",
      "Examples help for typical cases but give no rule for invoices that mix both conventions.",
      "After extraction the value is already in ISO form, so a parser cannot see the original ambiguity.",
      "Rules based on the supplier's country, plus a flag for mixed conventions, target the actual interpretation error.",
    ],
    source: examGuideSource(
      "4.3",
      "Including format normalization rules in prompts alongside strict output schemas to handle inconsistent source formatting",
    ),
  },
  {
    id: "core-d4-035",
    domain: "D4",
    objectives: ["O26"],
    scenario: "s6",
    question:
      "An audit of your insurance claim extraction finds two problems. When a claim form leaves the date of the incident blank, incident_date, a required string, is filled with dates such as the form's submission date. And for a kitchen flooded by fire-fighting water, claim_type (theft, water_damage, fire) is set to one of the two plausible types with no sign of doubt. Which two schema changes address these problems? (Select 2)",
    options: [
      "Let incident_date be null, and say in its description to leave it null when the form gives no incident date.",
      "Add a validation rule that rejects any incident_date equal to the submission date, so that the field cannot simply repeat it.",
      'Add an "other" value with a detail string to claim_type, for claims that fit none of the three listed types.',
      "Move incident_date into a free-text notes field, so that the model can describe in words what the form says about the date.",
      "Add a value to claim_type that the model uses when a claim fits two of the listed types equally well.",
    ],
    correct: [0, 4],
    explanation:
      'A required field forces the model to put a date in even when the form has none, so incident_date must be allowed to stay empty. A claim that fits two listed types is ambiguous rather than unlisted, so claim_type needs a value that expresses this doubt. An "other" value covers types outside the list, a validation rule against one specific date only pushes the model toward a different invented date, and free text loses the structured field downstream systems rely on.',
    optionExplanations: [
      "A nullable field lets the model report a missing date instead of substituting another one.",
      "The rule blocks one wrong date but still forces the model to invent some date.",
      '"other" is meant for types outside the list; this claim fits two listed types.',
      "Free text gives up the structured date field that downstream processing needs.",
      "A value for ambiguous cases lets the model signal that two listed types fit.",
    ],
    source: examGuideSource(
      "4.3",
      'Adding enum values like "unclear" for ambiguous cases and "other" + detail fields for extensible categorization',
    ),
  },
  {
    id: "core-d4-036",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s6",
    question:
      "Your team wants to move as much work as possible to the Message Batches API for its 50% discount. Which two of these workloads are good fits for batch processing? (Select 2)",
    options: [
      "A merge check whose results developers need within 10 minutes, submitted as a new batch every 5 minutes.",
      "Re-tagging 200,000 catalogue items for a product launch in three weeks, with the work started this weekend.",
      "An assessment agent that calls your own get_payment_history tool two or three times while working on each supplier.",
      "Categorizing last quarter's 1 million support tickets for a management report due in two weeks.",
      "A support chat in which customers wait for each answer before they type their next message.",
    ],
    correct: [1, 3],
    explanation:
      "Batch processing suits work that nobody waits for and that can take up to 24 hours. Re-tagging a catalogue weeks before a launch and categorizing tickets for a report due in two weeks both qualify. A merge check needed within 10 minutes cannot rely on batches that have no latency guarantee, however often they are submitted. An agent that must call your own tool mid-request cannot do so inside a batch request, and a live chat blocks a waiting customer.",
    optionExplanations: [
      "Frequent submission does not change the missing latency guarantee; a 10-minute need is not met reliably.",
      "Weeks of lead time easily absorb the batch processing window.",
      "A batch request cannot pause to run your own tool and continue.",
      "A two-week deadline comfortably covers batch processing.",
      "Customers waiting for each reply need synchronous responses.",
    ],
    source: examGuideSource(
      "4.5",
      "Matching API approach to workflow latency requirements: synchronous API for blocking pre-merge checks, batch API for overnight/weekly analysis",
    ),
  },
  {
    id: "core-d4-037",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      "Your insurance claim extraction validates every result. When validation fails, it sends the claim form, the failed output and the specific validation error back to the model. For which two failures will re-sending this feedback lead to a corrected extraction? (Select 2)",
    options: [
      'The incident date was returned as "3rd of March" although the field description asks for ISO 8601.',
      "The claimant's bank details are on a second form that was not uploaded with the claim.",
      "The repair estimate was placed in the deductible field instead of the estimate field.",
      "The page with the damage description is completely blank in the scan the model receives.",
      "The output stopped at max_tokens because the claim lists 900 damaged household items.",
    ],
    correct: [0, 2],
    explanation:
      "Error feedback helps when the information is in the form and the model put it in the wrong format or field, as with a wrongly formatted date or an amount in the wrong field. It cannot help when the information is not in what the model receives, whether it is on a form that was never uploaded or on a blank page. A response cut off at max_tokens will be cut off again; it needs the work split into smaller parts, not feedback.",
    optionExplanations: [
      "A format mismatch is a typical case that feedback with the error corrects.",
      "No feedback can extract details from a form the model never sees.",
      "A value in the wrong field can be moved once the error points it out.",
      "A blank page contains nothing to extract.",
      "The output limit is reached again on retry; splitting the work is needed instead.",
    ],
    source: examGuideSource(
      "4.4",
      "Implementing follow-up requests that include the original document, the failed extraction, and specific validation errors for model self-correction",
    ),
  },
  {
    id: "core-d4-038",
    domain: "D4",
    objectives: ["O30"],
    scenario: "s5",
    question:
      "Your CI review flags retry loops around network calls. Developers dismiss most of these comments, because a loop with a delay that grows and a cap on attempts is fine in this codebase, while loops that retry at once without a limit have caused two outages. Over two months the team added five exclusion rules for specific loop shapes, yet each week new variants appear that the review either flags wrongly or lets through. The category still catches about a third of the team's real bugs. What should you change?",
    options: [
      "Keep adding an exclusion rule to the review prompt for every new loop variant that developers report, so that the list covers the codebase over time.",
      "Switch the retry-loop category off, since its comments are mostly dismissed and developers have started to ignore them anyway.",
      "Add a second model call that re-checks every retry-loop comment before it is posted and drops the ones it considers harmless.",
      "Replace the rule list with a few paired snippets, a harmless loop and a dangerous one, each with a note on what makes the difference.",
    ],
    correct: [3],
    explanation:
      "Rules for specific shapes only cover the variants someone has already seen, which is why new ones keep slipping through. Paired examples of an acceptable and a harmful loop, with the reason for each verdict, show the model the distinction itself, so it can judge variants that no rule names. Switching the category off would also lose a third of the real bugs it catches, and a second call faces the same unclear boundary.",
    optionExplanations: [
      "A growing rule list matches only shapes that were already reported, so every new variant starts as a false positive or a miss.",
      "The category catches a third of the real bugs, so switching it off trades false positives for missed outages.",
      "A second call has no clearer idea of the boundary than the first, and it adds cost and latency to every review.",
      "Contrasting examples with reasons teach the difference between acceptable and harmful loops, which carries over to new variants.",
    ],
    source: examGuideSource(
      "4.2",
      "How few-shot examples enable the model to generalize judgment to novel patterns rather than matching only pre-specified cases",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure.",
      },
    ],
  },
  {
    id: "core-d4-039",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s3",
    question:
      'Your document analysis subagent extracts the funding source of each study. Last month you added three examples to its prompt, all journal articles with a "Funding" heading, and accuracy on journal articles rose to 97%. Since then, for preprints and agency reports, which name funders in a footnote or on the title page, the field reads "not stated" in 45% of cases, up from 20% before the examples. What is the most effective change?',
    options: [
      "Replace one or two of the examples with a preprint and an agency report that name their funders elsewhere, each with the expected value.",
      "Remove the three examples again and go back to the written instructions, since they made the results worse for preprints and agency reports.",
      "Add three more journal articles with a Funding heading as examples, so that the model sees the pattern more often and applies it more firmly.",
      "Add an instruction to search the whole document for funders, and mark the sentence in capital letters so that the model cannot overlook it.",
    ],
    correct: [0],
    explanation:
      "All three examples show the funder under one heading, so the model has learned that funding appears there and nowhere else. Examples that cover the structures actually found in the input, here a footnote and a title page, show where else the information can sit. Removing the examples would give up the gain on journal articles, and more examples of the same kind strengthen the narrow pattern instead of correcting it.",
    optionExplanations: [
      "Examples of the other document structures show where funders appear in them, which addresses the one-sided pattern.",
      "Removing the examples loses the improvement on journal articles; the problem is their one-sided selection, not examples as such.",
      "More examples of the same structure make the model rely even more on the heading it has learned to look for.",
      "A louder instruction only restates written guidance, which before the examples already missed 20% of these fields; it does not show where funders appear.",
    ],
    source: examGuideSource(
      "4.2",
      "Using few-shot examples to demonstrate correct handling of varied document structures",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Diverse: Cover edge cases and vary enough that Claude doesn't pick up unintended patterns.",
      },
    ],
  },
  {
    id: "core-d4-040",
    domain: "D4",
    objectives: ["O30"],
    scenario: "s5",
    question:
      "Your CI job flags breaking API changes in pull requests. It catches renamed or removed endpoints, but misses changes that keep the signature and alter behaviour, such as a new default value, and it flags harmless additions like a new optional field. Your team also treats a change to any error code as breaking, unlike many projects. The instructions already define a breaking change. You will add examples, and the prompt may grow by about 1,500 tokens at most. Which two choices make them most effective? (Select 2)",
    options: [
      "Write about twenty examples, each with an explanation, one for every kind of change the team has met, so that new changes can be matched to them.",
      "Include changes that keep the signature but alter behaviour, and harmless additions, since these are the cases the job gets wrong today.",
      "Take the examples from a well-known open-source project's compatibility guide, so that they follow widely accepted rules for breaking changes.",
      "Show each example only as the verdict breaking or not breaking, without an explanation, so that the output stays short and easy to parse.",
      "For each example, explain why it does or does not break callers, compared with a similar-looking change that gets the other verdict.",
    ],
    correct: [1, 4],
    explanation:
      "The job fails on two kinds of change, so a few examples should target exactly those cases. Explaining why one change breaks callers while a similar-looking one does not shows the judgment behind the verdict, which the model can apply to changes no example covers. Twenty examples would exceed the token limit and invite matching, and examples from another project would teach rules that differ from the team's own.",
    optionExplanations: [
      "Twenty explained examples would not fit into about 1,500 tokens, and the guide recommends a few targeted examples rather than one per case.",
      "These are the cases the job misjudges, so examples of them address the errors that the definition alone did not prevent.",
      "Another project's rules may not treat error codes as breaking, so these examples would contradict the team's own definition.",
      "Bare verdicts show the result but not the reasoning, so the model has less to go on when it meets a new kind of change.",
      "Contrasting each case with a similar one and giving the reason lets the model carry the distinction over to unfamiliar changes.",
    ],
    source: examGuideSource(
      "4.2",
      "Creating 2-4 targeted few-shot examples for ambiguous scenarios that show reasoning for why one action was chosen over plausible alternatives",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote: "Relevant: Mirror your actual use case closely.",
      },
    ],
  },
  {
    id: "core-d4-041",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      'Your pipeline extracts material quantities from site managers\' daily reports into an amount field (nullable number), a unit field and raw_text with the original wording. The cost system downstream must only receive exact amounts. Measured entries like "12 m³ concrete" are extracted correctly. For informal ones such as "a few pallets of bricks" or "most of the sand delivery", 25% of records contain an invented amount like 3 or 0.8, although the prompt says to leave amount empty unless a figure is written. What is the most effective improvement?',
    options: [
      "Make amount a required field, so that the model has to decide on a value for every entry and cannot leave the field out by mistake.",
      "Move the rule about empty amounts to the top of the prompt and phrase it more forcefully, for example as NEVER estimate an amount.",
      'Add an "approximate" option to the unit field, so that the model can mark informal quantities as estimates instead of exact values.',
      "Add a few informal entries from real reports to the prompt as examples, each with amount left null and the wording kept in raw_text.",
    ],
    correct: [3],
    explanation:
      "The schema already allows null and the rule is stated, yet the model still turns vague wordings into numbers. Examples of exactly these informal entries, each showing the expected output, are an effective way to reduce this kind of fabrication in extraction. A required field would increase the pressure to invent a value, and the approximate marker still sends an invented number to a system that may only receive exact amounts.",
    optionExplanations: [
      "A required field pushes the model to supply a value, which makes invented amounts more likely, not less.",
      "The rule is already in the prompt and is not followed for these entries; restating it louder does not show what the correct output looks like.",
      "The marker labels the guess but still produces an invented number, which the stem rules out for the cost system.",
      "Examples of the informal cases show the expected null output and reduce fabrication where the written rule alone did not.",
    ],
    source: examGuideSource("4.2", "handling informal measurements"),
  },
  {
    id: "core-d4-042",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s5",
    question:
      'Your CI review includes a security section that says "Flag any code that could be a security risk." Only 20% of security comments are accepted: most point at internal admin scripts or warn that a value "might" be unsafe without showing where it comes from. Among the accepted ones are a search parameter pasted into SQL, an uploaded file name used to build a storage path, and a form field passed to a shell call. Bug comments are accepted 85% of the time. What change would raise the precision of the security comments most?',
    options: [
      "Have the model mark each security comment as certain or uncertain, and drop every comment it marks as uncertain before posting.",
      "Restrict security comments to cases where data a user can control reaches a database, file system or shell call without being checked.",
      "Pause the security category until a better prompt is ready, and keep the bug comments running in the meantime.",
      "Add three few-shot examples that show the required layout of a security comment: location, risk, severity and suggested fix.",
    ],
    correct: [1],
    explanation:
      "The instruction does not say what counts as a security issue, so the model flags anything that sounds risky. The accepted comments share one pattern, user-controlled data reaching a sensitive operation unchecked, and turning that into the reporting criterion defines which findings to report and which to skip. Self-assessed certainty does not fix an unclear definition, and pausing the category restores trust but does not make the security comments more precise.",
    optionExplanations: [
      "Filtering by the model's own certainty keeps the vague definition; the model can be certain about a speculative remark.",
      "A specific criterion drawn from the accepted comments tells the model precisely which cases are worth reporting.",
      "Pausing a high-false-positive category can restore trust, but the question is how to raise precision, and pausing does not change the prompt.",
      "Examples of the layout make comments consistent in form, but they do not tell the model which cases to report.",
    ],
    source: examGuideSource(
      "4.1",
      "Writing specific review criteria that define which issues to report (bugs, security) versus skip (minor style, local patterns) rather than relying on confidence-based filtering",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Claude responds well to clear, explicit instructions. Being specific about the output you want can help enhance results.",
      },
    ],
  },
  {
    id: "core-d4-043",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s3",
    question:
      'Your web search subagent\'s prompt says "Return only sources that are highly relevant and trustworthy." For a report on battery recycling rates it returned 38 sources, and the reviewers kept 11. The rest were vendor blog posts, news items repeating the same press release, and studies on battery production rather than recycling. The report needs recent figures that can be traced to original data, and many of the best figures come from government statistics offices. Which two prompt changes would improve precision most? (Select 2)',
    options: [
      "State what qualifies: sources from the last five years that publish recycling figures from their own data or cite official statistics directly.",
      "Limit the subagent to the twelve sources it ranks as most relevant, so that the synthesis agent receives a short and manageable list.",
      "Accept only articles from peer-reviewed journals, since peer review is the most widely recognized sign that a source can be trusted.",
      "List what to leave out, such as promotional material from companies in the industry, secondhand coverage of one announcement, and adjacent topics.",
      "Let the subagent return all sources it finds, and have the synthesis agent discard the weak ones while it writes the report.",
    ],
    correct: [0, 3],
    explanation:
      "Words like relevant and trustworthy leave the subagent to guess the boundary, so it returns too much. Naming what qualifies, recent figures backed by original or official data, and naming the kinds of material the reviewers threw out turns that guess into a clear rule. The peer-review filter is concrete but wrong for this report, because it would drop the statistics offices, and a fixed cap or late filtering does not define what counts.",
    optionExplanations: [
      "Concrete inclusion criteria taken from the report's needs tell the subagent exactly which sources to return.",
      "A fixed cap still ranks by the same vague notion of relevance and may cut good sources while keeping weak ones.",
      "This is a concrete criterion, but it excludes government statistics, which the stem names as a main source of the needed figures.",
      "Explicit exclusion criteria for the rejected kinds of material tell the subagent what to skip.",
      "The filtering would happen at the wrong place: the synthesis agent spends context on weak sources and has no clearer criteria.",
    ],
    source: examGuideSource(
      "4.1",
      "fail to improve precision compared to specific categorical criteria",
    ),
  },
  {
    id: "core-d4-044",
    domain: "D4",
    objectives: [],
    scenario: "s6",
    question:
      'Unit prices fail validation on every retry for invoices that only say "prices as per framework agreement". The agreements are in your document store. What should you change?',
    options: [
      "Retry with the invoice, the failed output and the exact validation error.",
      "Send the referenced agreement along with the invoice in the request.",
      "Route each such invoice straight to a person for manual pricing.",
      "Enable strict tool use so that unit_price always matches the schema.",
    ],
    correct: [1],
    explanation:
      "Retries can only fix what the model can find. These prices exist only in a framework agreement the model never receives, so no error message, however specific, can produce them. Because the agreement is already in your document store, adding it to the request makes the information present, and the extraction can succeed. Manual review is the fallback for information you cannot obtain, not for information you already hold.",
    optionExplanations: [
      "This is the right shape for fixing format or placement errors, but the prices are not in the invoice, so the model has nothing to correct them from.",
      "The agreement holds the missing prices; once it is part of the request, the model can extract them and validation can pass.",
      "A person would succeed, but here the source is already in your store, so routing adds manual work that a complete request avoids.",
      "Strict tool use guarantees that the output matches the schema, not that a value missing from the invoice appears; the model could only invent a price.",
    ],
    source: examGuideSource("4.4", "information exists only in an external document not provided"),
  },
  {
    id: "core-d4-045",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      "Your lease extraction returns one monthly_rent value per contract. Finance notices that for 3% of leases the extracted rent differs from the amount tenants are later billed; spot checks show one figure in the summary table and another, such as €2,450 instead of €2,400, in the rent clause. Finance wants every such lease flagged, must see both figures, and can check about 5% of all leases by hand. Which two changes meet these requirements? (Select 2)",
    options: [
      "Instruct the model to take the amount from the rent clause whenever the table differs, since the clause is the binding part of the lease.",
      "Extract the rent stated in the summary table and the rent stated in the rent clause into two separate fields of the output.",
      "Retry the extraction with the mismatch as feedback until the model returns one consistent rent amount for the lease.",
      "Send every lease to finance for a full manual check of all rent amounts, so that no mismatch can slip through unnoticed.",
      "Add a yes/no field that marks a lease whose rent figures contradict each other somewhere within the document.",
    ],
    correct: [1, 4],
    explanation:
      "The conflict is in the source document, so no extraction can resolve it correctly on its own. Capturing both stated amounts keeps what the document says, and a flag for inconsistent source data sends exactly the 3% of affected leases to a person, which fits the review capacity. Preferring the clause hides the conflict, retries push the model to invent consistency, and checking every lease exceeds what finance can handle.",
    optionExplanations: [
      "A fixed preference still returns one amount silently, so finance neither sees both amounts nor gets a flag.",
      "Two fields preserve both stated amounts, which finance needs to decide which one is right.",
      "Retries cannot remove a conflict that is in the document; they only pressure the model into choosing one amount.",
      "Checking every lease would need far more than the 5% of leases finance can review by hand.",
      "A conflict flag marks exactly the affected leases for review instead of hiding the inconsistency.",
    ],
    source: examGuideSource(
      "4.4",
      'adding "conflict_detected" booleans for inconsistent source data',
    ),
  },
  {
    id: "core-d4-046",
    domain: "D4",
    objectives: ["O27"],
    scenario: "s3",
    question:
      "Your document analysis subagent now returns study data through a tool defined with strict: true. Parse failures, previously 6% of outputs, have dropped to zero, and a teammate proposes removing the validation step after extraction to save latency. That step checks field types, checks that required fields are present, and checks that the reported subgroup sizes add up to the total sample size. How should you respond?",
    options: [
      "Remove the whole step, since strict mode guarantees that every output matches the schema and is therefore a valid extraction.",
      "Keep the whole step unchanged, since strict mode only reduces syntax errors and cannot guarantee that the field types are correct.",
      "Drop the type and required-field checks, but keep the subgroup sum check, since matching the schema says nothing about whether values agree.",
      "Replace the step with minimum and maximum limits on each size field in the schema, so that strict mode rejects implausible values.",
    ],
    correct: [2],
    explanation:
      "Strict tool use guarantees that the input follows the schema, so type and required-field checks no longer find anything. It does not guarantee that the values are right: subgroup sizes can be well-formed integers and still not add up to the total. That semantic check has to stay. Keeping everything is the cautious alternative, but its reasoning is wrong, and schema limits cannot express a relationship between fields.",
    optionExplanations: [
      "Schema compliance removes syntax and type errors, but values that contradict each other are still valid according to the schema.",
      "Strict mode does guarantee schema-conforming types and required fields; only the semantic check still has work to do.",
      "The schema covers structure, while the sum check catches semantic errors that tool use does not prevent.",
      "Per-field limits cannot check that several fields add up, so the semantic errors would pass unnoticed.",
    ],
    source: examGuideSource(
      "4.4",
      "The difference between semantic validation errors (values don't sum, wrong field placement) and schema syntax errors (eliminated by tool use)",
    ),
    docs: [
      {
        label: "Claude API docs: Strict tool use",
        url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use.md",
        quote:
          "Setting strict: true on a tool definition guarantees Claude's tool inputs match your JSON Schema.",
      },
    ],
  },
  {
    id: "core-d4-047",
    domain: "D4",
    objectives: ["O30"],
    scenario: "s5",
    question:
      'Three weeks ago you added a free-text detected_pattern field to every CI review finding, so that you could group the findings developers dismiss. The dashboard now shows 1,900 distinct values for 2,300 dismissed findings, such as "unused import", "import not used" and "unused-import (python)", and no group has more than a handful of entries. Developers refuse any extra step when dismissing, and the pipeline may not gain additional scheduled jobs or model calls. What should you change?',
    options: [
      "Remove detected_pattern and group the dismissed findings by file path instead, since paths stay stable from one pull request to the next.",
      "Ask developers to pick a reason from a fixed list whenever they dismiss a finding, instead of relying on the label the model writes.",
      "Run a weekly Claude job that clusters the free-text values into groups, so that the dashboard can show counts per cluster.",
      "Let the model choose detected_pattern from a set list of the team's known patterns, with a catch-all value plus a short note for new ones.",
    ],
    correct: [3],
    explanation:
      "Labelling each finding with the code construct behind it is the right idea, but free text gives almost every finding its own label, so nothing can be counted. A set list makes the values stable and countable, and a catch-all with a short note keeps new patterns visible so the list can grow. A clustering job is ruled out by the stem, and asking developers adds the step they refuse.",
    optionExplanations: [
      "File paths group findings by location, not by the code construct that triggers them, which is what the analysis needs.",
      "A dismissal reason from developers adds exactly the extra step the stem rules out.",
      "A weekly clustering job is an additional scheduled model call, which the stem does not allow.",
      "Stable values make dismissals countable by pattern, and the catch-all note shows which patterns are still missing from the list.",
    ],
    source: examGuideSource(
      "4.4",
      "tracking which code constructs trigger findings (detected_pattern field) to enable systematic analysis of dismissal patterns",
    ),
  },
  {
    id: "core-d4-048",
    domain: "D4",
    scenario: "s5",
    question:
      "Your CI review checks each changed file in its own pass. It missed a bug where one file renamed a JSON field that another changed file still reads. You add an integration pass. What should it receive?",
    options: [
      "All changed files in full, with every local check run again across them.",
      "The fields, payloads and signatures each changed file produces or consumes.",
      "Only the files that the per-file passes flagged, with their findings attached.",
      "The per-file findings for every changed file, without the code itself.",
    ],
    correct: [1],
    explanation:
      "The per-file passes already cover local issues; the integration pass exists for what happens between files. Giving it the fields, payloads and signatures each changed file produces or reads lets it compare both sides of every hand-off without the diluted attention of a full review. Flagged files alone would have missed this bug, since neither file looked wrong on its own, and findings without code cannot show a renamed field.",
    optionExplanations: [
      "Repeating all local checks over every file at once brings back the diluted attention that splitting the review was meant to remove.",
      "The interfaces show what each file hands on and expects, which is where a renamed field breaks.",
      "Neither file was flagged here, since each looks correct on its own, so the mismatch would stay unseen.",
      "Findings describe local issues; without the code the pass cannot see which field names each file uses.",
    ],
    source: examGuideSource("4.6", "separate integration passes for cross-file data flow analysis"),
  },
  {
    id: "core-d4-049",
    domain: "D4",
    scenario: "s4",
    question:
      "Your developer productivity agent writes database migration scripts on request. One Claude session writes each script, and you are adding a review step in a separate Claude instance that should catch subtle bugs before an engineer sees the script. Which two inputs should the reviewing instance receive? (Select 2)",
    options: [
      "The generated script together with the current schema definition that the script is meant to change.",
      "The writer's step-by-step reasoning, so that the reviewer understands why each statement was written the way it was.",
      "The engineer's original request with its acceptance criteria, so that the review can check the script against them.",
      "Nothing beyond the script itself, so that no stated requirement can bias the reviewer's judgment of the code.",
      "Only the statements the writer marked as risky, so that the review stays short and focuses on the critical parts.",
    ],
    correct: [0, 2],
    explanation:
      "An independent reviewer works best without the writer's reasoning, because that reasoning carries the same assumptions that let the bug through. It still needs what the code must be judged against: the script with the schema it changes, and the request with its acceptance criteria. Removing the requirements too goes a step too far, because the reviewer then cannot tell whether the script does what was asked.",
    optionExplanations: [
      "The script and the schema it changes are the material the reviewer has to check.",
      "The writer's reasoning is exactly the context that makes a reviewer less likely to question the writer's decisions.",
      "The requirements let the reviewer check that the script does what was asked, not only that it looks correct.",
      "Independence means no writer's reasoning, not no requirements; without them the reviewer cannot judge the script against its purpose.",
      "Letting the writer choose what gets reviewed carries over its blind spots, and bugs in unmarked statements would go unchecked.",
    ],
    source: examGuideSource(
      "4.6",
      "Using a second independent Claude instance to review generated code without the generator's reasoning context",
    ),
    docs: [
      {
        label: "Claude Code docs: Best practices",
        url: "https://code.claude.com/docs/en/best-practices.md",
        quote:
          "You're reviewing code you didn't write. Compare the changed files against the spec you're given,",
      },
    ],
  },
  {
    id: "core-d4-050",
    domain: "D4",
    objectives: [],
    scenario: "s5",
    question:
      "Last month your CI review was split into one pass per changed file plus one cross-file pass. So that no pass lacks context, every per-file pass receives the whole diff. On pull requests with 30 or more files, developers now see the same finding up to four times, and some findings contradict each other: one pass says the API handler must reject empty names, another says the validator should do it. What should you change?",
    options: [
      "Give each file's pass only that file and ask it for issues inside the file, leaving anything that spans files to the cross-file pass.",
      "Keep the whole diff in every pass and remove duplicate findings in code, by location and message, before anything is posted.",
      "Go back to a single pass over the whole pull request, so that each finding is produced once and cannot contradict another.",
      "Add a final model call that reads all findings and keeps one version wherever two of them disagree about the same code.",
    ],
    correct: [0],
    explanation:
      "Splitting a large review works because each pass looks at one file with full attention, while a separate pass handles what crosses files. Feeding every pass the whole diff undoes that: each pass comments on the entire pull request, so findings repeat and passes judge the same code differently. Scoping each pass to its own file restores the split. Removing duplicates in code hides the copies but leaves the contradictions and the diluted attention.",
    optionExplanations: [
      "Each pass then keeps one file in focus and cannot comment on other files, so copies and conflicts disappear, while the cross-file pass still covers what passes between files.",
      "Removing exact copies does not touch contradictory findings, which have different messages, and every pass still spreads its attention over the whole diff.",
      "One pass over 30 or more files brings back the attention dilution that the split was meant to remove, so findings on large pull requests would get worse again.",
      "An extra call adds cost and only picks between conflicting findings; it does not stop every pass from reviewing the whole diff, which causes them.",
    ],
    source: examGuideSource(
      "4.6",
      "splitting large reviews into per-file local analysis passes plus cross-file integration passes to avoid attention dilution and contradictory findings",
    ),
  },
  {
    id: "core-d4-051",
    domain: "D4",
    scenario: "s6",
    question:
      "Each night you submit 6,000 product sheets to the Message Batches API for attribute extraction. A loader reads the results file and writes line 1 to the first product in the submitted list, line 2 to the second, and so on. Spot checks find that some products carry another product's weight and colour, and each night different products are affected. The extractions themselves are correct for the sheets they came from. What should you change?",
    options: [
      "Sort the product list by SKU before each submission, so that the results file comes back in the same order as the products.",
      "Give every request a custom_id derived from the product's SKU, and have the loader match each result to its product by that id.",
      "Have the loader start only after every request in the batch has succeeded, so that it never reads a results file that is incomplete.",
      "Have the model copy the SKU from the product sheet into its output, and match each result to a product by that value.",
    ],
    correct: [1],
    explanation:
      "Batch results can come back in any order, so matching them by position assigns some results to the wrong products, and which ones changes from night to night. A custom_id set by your own code ties each result to its request regardless of position. Sorting does not make the order guaranteed, waiting for completion solves a different problem, and a SKU copied by the model can be misread or missing.",
    optionExplanations: [
      "The order of the results is not guaranteed, however the requests are sorted.",
      "The custom_id ties each result to its request regardless of where it appears in the results file.",
      "The file is not incomplete; even a complete results file lists results in any order.",
      "This depends on the model reading the SKU correctly, while a custom_id is set reliably by your own code.",
    ],
    source: examGuideSource("4.5", "custom_id fields for correlating batch request/response pairs"),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote:
          "Batch results can be returned in any order, and might not match the ordering of requests when the batch was created.",
      },
    ],
  },
  {
    id: "core-d4-052",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s5",
    question:
      "Each night at 10 p.m. your job generates tests for about 400 changed modules. For each module the model writes tests, runs them through your own run_tests tool, and fixes failures, usually in two or three rounds. The tests must be ready every morning at 7 a.m. A cost review of the pipeline lists this job as a candidate for the Message Batches API. What should you do?",
    options: [
      "Move it to batches and submit each round of tool results as a new batch, repeating until every module's tests pass.",
      "Move it to batches and run the test suite before submitting, so that the results are already inside each request.",
      "Keep the run-and-fix loop on the synchronous API, since it needs tool results mid-task and has a fixed morning deadline.",
      "Batch only the first round, in which the model writes the tests, and run the later fix rounds on the synchronous API.",
    ],
    correct: [2],
    explanation:
      "A batch request cannot run your tool and continue with its result, so each round would need a new batch. A batch can take up to 24 hours without a latency guarantee, so not even one batch round is promised to finish within nine hours. Running the tests in advance does not work here, because the tests are written during the request. The loop therefore stays synchronous. Note: the current docs list tool use, including server tools that Anthropic runs itself, among the features that can be batched; your own tools still cannot run inside a batch request.",
    optionExplanations: [
      "Each batch round can take up to 24 hours, so not even the first round is guaranteed to finish by 7 a.m.",
      "Including results in the request works for data that exists beforehand, but these tests do not exist until the model writes them.",
      "The loop needs your tool's results within the task, and the deadline rules out batch rounds without a latency guarantee.",
      "The first round would still be a batch, which has no guarantee of finishing before 7 a.m., so the deadline is still at risk.",
    ],
    source: examGuideSource("4.5", "Matching API approach to workflow latency requirements"),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote: "Batches expire if processing does not complete within 24 hours.",
      },
    ],
  },
  {
    id: "core-d4-053",
    domain: "D4",
    objectives: ["O31"],
    scenario: "s5",
    question:
      'Your CI job compares each pull request\'s description with its diff, guided by the instruction "Review the description for quality." It posts about 12 remarks per pull request, and developers dismiss 80% of them: wording, missing detail on small refactors, summaries that do not list every change. Meanwhile a description claiming "no schema changes" on a diff that adds a column passed without a remark. The release process relies on this check to catch undeclared schema changes. What change improves precision most?',
    options: [
      "Remark only when the description omits or denies a schema, public API or configuration change that the diff contains, and skip wording and length.",
      'Keep the instruction but add "only report problems you are highly confident about", so that remarks on small refactors drop out.',
      "Pause the description check until better criteria exist, since its false alarms are teaching developers to ignore the job's other comments.",
      "Require every description to follow a template with a section for schema changes, so that the job can compare each section with the diff.",
    ],
    correct: [0],
    explanation:
      '"Quality" lets the model treat every gap or imprecise word as a finding, so the one change that matters drowns in style remarks. Naming the categories that must be reported, undeclared schema, API or configuration changes, and the ones to skip gives the job a boundary it can apply to every pull request. Asking for high confidence does not define what to report, so precision barely changes. Pausing would restore trust, but the release process needs the check to keep running.',
    optionExplanations: [
      "Explicit categories to report and to skip separate undeclared changes from remarks about wording and length.",
      "General instructions like reporting only high-confidence findings do not improve precision the way a specific criterion does.",
      "Pausing a noisy category restores trust, but the release process relies on this check to catch undeclared schema changes.",
      "A template shifts work to developers and still does not tell the job which differences are worth a remark.",
    ],
    source: examGuideSource(
      "4.1",
      'How general instructions like "be conservative" or "only report high-confidence findings" fail to improve precision compared to specific categorical criteria',
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote: "The more precisely you explain what you want, the better the result.",
      },
    ],
  },
  {
    id: "core-d4-054",
    domain: "D4",
    objectives: [],
    scenario: "s1",
    question:
      "Each night your support system sends the day's 9,000 closed conversations to the Message Batches API, which tags each with a root cause for a weekly report. To keep the request count low, a teammate packs 150 conversations into each request and asks for a JSON list of their tags. Each night, 3 or 4 of the 60 requests end with an error or are cut off at max_tokens, and each loses the tags of all 150 conversations. The team wants to keep the batch discount. What should you change?",
    options: [
      "Raise max_tokens for every request and keep the packs of 150 conversations, so that the longer lists of tags fit into each response.",
      "Move the tagging to the synchronous API, so that a failed pack is noticed at once and can be sent again the same night.",
      "Cut the packs to 50 conversations and resend each failed pack in full, so that a single failure costs fewer tags than today.",
      "Send each conversation as a request of its own, with its conversation id as custom_id, and resend only the ones that fail.",
    ],
    correct: [3],
    explanation:
      "A batch processes each request on its own and labels its result with the request's custom_id, so the request is the unit that succeeds, fails and can be resent. Packing 150 conversations ties their fate together: one error or truncated list loses all of them. One conversation per request, identified by its id, limits a failure to that conversation and lets you resend exactly the failed ones. Smaller packs only shrink the loss.",
    optionExplanations: [
      "A higher limit helps with truncation until the daily volume grows, and an error still loses all 150 tags in the request.",
      "The synchronous API gives up the batch discount the team wants to keep, and a weekly report does not need immediate results.",
      "Smaller packs reduce the loss per failure but do not remove it, and every failure still costs the tags of conversations that had nothing wrong with them.",
      "Each request then stands for one conversation, so a failure affects only that conversation, and custom_id shows exactly which ones to resend.",
    ],
    source: examGuideSource("4.5", "resubmitting only failed documents (identified by custom_id)"),
    docs: [
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote:
          "The batch is then processed asynchronously, with each request handled independently.",
      },
      {
        label: "Claude API docs: Batch processing",
        url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing.md",
        quote: "All usage is charged at 50 percent of the standard API prices.",
      },
    ],
  },
  {
    id: "core-d4-055",
    domain: "D4",
    objectives: [],
    scenario: "s3",
    question:
      'Your web search subagent has two tools, search_news and search_scholarly. Both descriptions already state input formats, typical queries and when to prefer the other tool. Each subtopic has a fixed budget of searches, and the coordinator passes only the subtopic text, with a task template that is fixed this quarter. Clear requests are routed correctly, but for queries like "latest evidence on microplastics in drinking water", which could need recent reporting or peer-reviewed studies, logs show the subagent picks search_news in about half the runs and search_scholarly in the rest. What is the most effective change?',
    options: [
      "Tell the subagent to use search_scholarly whenever it is unsure, since peer-reviewed sources carry more weight in the reports.",
      "Show a handful of past unclear queries in the prompt, each with the tool that served it better and what made the difference.",
      "Have the subagent call both tools for every unclear query and let the synthesis subagent discard whichever results are less useful.",
      "Have the coordinator name the tool in each task it sends, so that the subagent no longer has to choose between the two.",
    ],
    correct: [1],
    explanation:
      "The descriptions are already detailed, and clear requests work, so the gap is judgment on borderline queries. A few targeted examples that show the choice and the reason against the alternative teach the model how to weigh such queries, and that judgment carries over to new ones. A blanket default removes the inconsistency by always choosing one side, even when recent reporting is what the query needs. Calling both tools spends the fixed search budget twice on each unclear query, and the coordinator cannot take over the choice while its template is fixed.",
    optionExplanations: [
      "A fixed default makes the choice consistent but often wrong, because some unclear queries do need recent reporting.",
      "Few-shot examples with reasoning show how to handle ambiguous cases and let the model generalize to queries no rule anticipated.",
      "Each subtopic has a fixed search budget, so running both tools on unclear queries uses it up twice as fast and leaves the choice to synthesis.",
      "The coordinator's task template is fixed this quarter, so it cannot add a tool choice to the tasks it sends.",
    ],
    source: examGuideSource(
      "4.2",
      "The role of few-shot examples in demonstrating ambiguous-case handling",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote: "Cover edge cases and vary enough that Claude doesn’t pick up unintended patterns.",
      },
    ],
  },
  {
    id: "core-d4-056",
    domain: "D4",
    objectives: [],
    scenario: "s1",
    question:
      "Your support agent's prompt pastes three sample exchanges between its rules and the live conversation. Some replies now use a sample customer's name or order number. What helps most?",
    options: [
      "Remove the samples and describe the reply style in words instead.",
      "Add a rule in capitals never to reuse names from the samples.",
      "Wrap each sample in example tags, apart from the live conversation.",
      "Move the samples to the end, after the live conversation.",
    ],
    correct: [2],
    explanation:
      "Sample exchanges are a strong way to keep replies consistent, but here the model cannot tell where the samples end and the real conversation begins, so their details leak into replies. Marking each sample with example tags, separate from the rules and the live input, keeps the benefit of few-shot examples and makes clear which content is only illustration. Deleting the samples gives up that consistency, and a capitalized rule patches one symptom.",
    optionExplanations: [
      "When detailed instructions alone produce inconsistent output, examples are the more effective technique, so this trades the leak for less consistent replies.",
      "A forceful rule covers names only and leaves order numbers and other details; it also does not show the model where the samples end.",
      "Tags mark each sample as an example, distinct from the rules and the conversation, so the model can follow the style without treating sample details as real.",
      "Moving the samples changes their position but leaves them unmarked, so the model still has no clear boundary between samples and the real conversation.",
    ],
    source: examGuideSource(
      "4.2",
      "Few-shot examples as the most effective technique for achieving consistently formatted, actionable output",
    ),
    docs: [
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Wrap examples in <example> tags (multiple examples in <examples> tags) so Claude can distinguish them from instructions.",
      },
      {
        label: "Claude API docs: Prompting best practices",
        url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices.md",
        quote:
          "Wrapping each type of content in its own tag (for example, <instructions>, <context>, <input>) reduces misinterpretation.",
      },
    ],
  },
  {
    id: "core-d4-057",
    domain: "D4",
    objectives: ["O29"],
    scenario: "s6",
    question:
      "Your shipping-manifest extraction checks that the package weights add up to the stated gross weight. On a failure it asks the model for a corrected result; traces of these retry requests show the system prompt with the extraction instructions, the previous output and the validation error, and nothing else. Retries now pass validation 90% of the time, but an audit finds that in a third of the corrected manifests the package weights no longer match the document: weights were changed so that they add up. What should you change?",
    options: [
      "Tell the model in the retry prompt never to change any weights and to correct only the fields that the validation error names.",
      "Stop retrying sum errors and send every manifest that fails the check straight to a human reviewer instead of back to the model.",
      "Lower the retry limit to one attempt, so that the model has fewer chances to adjust weights before a result is accepted.",
      "Include the manifest itself in each retry, next to the earlier output and the error, so that the model can re-read the actual weights.",
    ],
    correct: [3],
    explanation:
      "Without the manifest, the model can only make the numbers consistent with each other, so it adjusts weights until the check passes. Self-correction needs the source document next to the failed output and the specific error, so the model can find the misread value. Forbidding weight changes would also block the fix whenever the misread value is a package weight. The values exist in the manifest, so retries can succeed and human review is not required.",
    optionExplanations: [
      "Some failures come from a misread package weight, so forbidding weight changes blocks the correct fix along with the invented one.",
      "Retries work when the information is in the document, as it is here; sending every failure to people wastes reviewer time.",
      "Fewer attempts reduce how often weights are invented, but the remaining retry still lacks the document it needs.",
      "With the manifest in the follow-up, the model checks the weights against the source instead of making them fit the error.",
    ],
    source: examGuideSource(
      "4.4",
      "Implementing follow-up requests that include the original document, the failed extraction, and specific validation errors for model self-correction",
    ),
  },
  {
    id: "core-d4-058",
    domain: "D4",
    objectives: ["O28"],
    scenario: "s6",
    question:
      'Your extraction reads leases of 150 to 220 pages in one request and fills 35 fields. Audits show two patterns: fields whose clauses sit in the second half of a lease are empty or wrong twice as often as the others, and in 9% of leases two fields that depend on the same defined term, such as "Commencement Date", carry different dates. Leases under 40 pages come out correctly, and reviewer capacity is fixed. Which two changes address both patterns? (Select 2)',
    options: [
      "Keep one request but tell the model to work through the lease section by section and to give later sections equal care.",
      "Extract the fields of each part of the lease in a pass of its own, so that every section gets the same focused attention.",
      "Move the definitions section to the end of the prompt, next to the last clauses, so that defined terms are fresh for the second half.",
      "Add a separate pass over all extracted fields and the definitions that checks fields relying on the same term against each other.",
      "Have the model give a confidence score for each field and send the fields that score low to a human reviewer for checking.",
    ],
    correct: [1, 3],
    explanation:
      "One pass over 200 pages spreads attention thin, so later clauses get less of it, and nothing compares fields that depend on each other. Focused passes per part give every section full attention, and a separate integration pass over all fields and the definitions catches contradictions between them. Moving the definitions changes what the model reads last, but it neither gives every section full attention nor checks fields against each other.",
    optionExplanations: [
      "An instruction to go section by section still runs in one pass over the whole lease, so attention stays diluted.",
      "Per-part passes give each section the attention that a single pass over 200 pages cannot.",
      "Reordering the prompt shifts attention rather than restoring it across all sections, and it does not compare dependent fields.",
      "A pass across all fields finds contradictions that no single per-part pass can see.",
      "Reviewer capacity is fixed, and routing fields to people afterwards does not change why the errors occur.",
    ],
    source: examGuideSource(
      "4.6",
      "Multi-pass review: splitting large reviews into per-file local analysis passes plus cross-file integration passes to avoid attention dilution and contradictory findings",
    ),
  },
  {
    id: "core-d4-059",
    domain: "D4",
    objectives: ["O23"],
    scenario: "s3",
    question:
      "Each quarter your research system extracts key data from 20,000 archived studies through the Message Batches API, and for audit reasons all studies of a quarter must be processed with the same prompt version. This quarter's batch has finished: 1,650 results failed validation because the prompt's date rule mishandles a format several publishers adopted, and the rule is now fixed. The other results passed. The data is due in nine days. What should you do?",
    options: [
      "Resubmit only the 1,650 failed studies, matched by custom_id, with the fixed date rule, and merge them with the results already stored.",
      "Test the fixed prompt on a sample that includes the new date format, then resubmit all 20,000 studies with it as one batch.",
      "Resubmit the 1,650 failed studies with the original prompt, so that every study of the quarter still uses the same prompt version.",
      "Repair the dates in the 1,650 failed results with a conversion script, so that the prompt and the stored results stay unchanged.",
    ],
    correct: [1],
    explanation:
      "Resubmitting only the failures is usually the efficient way to handle batch errors, but here it would leave the quarter with two prompt versions, which the audit rule forbids. Checking the fixed prompt on a sample first protects the second full run from another surprise, and nine days leave room for a batch. Resubmitting with the old prompt repeats the same failure, and a script that rewrites results replaces extraction with guesswork outside the prompt.",
    optionExplanations: [
      "Resubmitting only failures by custom_id is normally right, but it mixes two prompt versions in one quarter, which the audit rule forbids.",
      "A sample check before the full run raises first-pass success, and resubmitting everything keeps one prompt version for the quarter.",
      "The old prompt has the faulty date rule, so the same 1,650 studies would fail again.",
      "A script outside the prompt changes results without the model, and failed validations may lack the values a script would need.",
    ],
    source: examGuideSource(
      "4.5",
      "Using prompt refinement on a sample set before batch-processing large volumes to maximize first-pass success rates and reduce iterative resubmission costs",
    ),
  },
  {
    id: "core-d4-060",
    domain: "D4",
    objectives: [],
    scenario: "s5",
    question:
      "Your CI review checks each pull request in one pass. On pull requests with up to 15 files, audits find few missed bugs. On larger ones, they find three times as many, mostly local bugs inside a single file, such as a missing null check, that the review commented on only briefly. Larger pull requests account for a fifth of review spending. Splitting a review into a pass per file plus a cross-file pass roughly doubles its cost, and total review cost may grow by at most 30%. What should you do?",
    options: [
      "Split every pull request into a pass per file plus a cross-file pass, so that all reviews follow one consistent structure.",
      "Keep one pass for large pull requests and tell the model to review every file with the same depth, however many files the diff contains.",
      "For large pull requests, review only the 15 files with the most changed lines, so that each review stays at its usual size.",
      "Split only pull requests above 15 files into a pass per file plus a cross-file pass, and keep one pass for the rest.",
    ],
    correct: [3],
    explanation:
      "The audit data locate the problem: one pass loses attention on large pull requests, while small ones are reviewed well. Splitting large reviews into file-level passes plus a cross-file pass fixes that dilution. Applying it only above 15 files doubles a fifth of spending, about 20% more in total, within the 30% limit. Splitting every pull request would roughly double total cost and buy nothing for small pull requests, which already do well.",
    optionExplanations: [
      "This fixes large reviews too, but it doubles the cost of every review, about 100% more in total, far beyond the 30% limit, with no gain on small pull requests.",
      "An instruction does not change how much attention one pass can spread over many files, so many files would still get only a brief look.",
      "Skipping files means bugs in them cannot be found at all, which trades briefly reviewed files for files that are not reviewed at all.",
      "Large reviews get focused passes and a check across files, small ones stay as they are, and the added cost of about 20% fits the budget.",
    ],
    source: examGuideSource(
      "4.6",
      "Splitting large multi-file reviews into focused per-file passes for local issues plus separate integration passes for cross-file data flow analysis",
    ),
  },
];
