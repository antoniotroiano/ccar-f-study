import type { TopicExtras } from "../../types";

const CHECKED = "2026-10-20";

export const LEARN_EXTRA_D4: Record<string, TopicExtras> = {
  "4.1": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A prompt that asks for a review, an extraction or a classification leaves a lot open: what counts, what does not, how serious it is. Whatever you leave open, the model fills with its own guess, and the guess can differ from run to run. Explicit criteria close those gaps. They name the categories to report, the ones to skip and how to rate what is found.",
            'The prompting docs say it plainly: Claude responds well to clear, explicit instructions, and the more precisely you explain what you want, the better the result. They describe Claude as a brilliant but new employee who lacks context on your norms. Their "golden rule" is a good test for any criteria: show the prompt to a colleague with minimal context and ask them to follow it. If they would be confused, so will Claude.',
          ],
        },
        {
          heading: "Criteria, not attitude",
          paragraphs: [
            'An instruction like "be conservative" or "only report findings you are confident about" describes an attitude. The model cannot turn it into a rule, because it does not know where your line is. The same code comment may count as a finding in one run and not in the next. A criterion describes the line itself: "report a comment only when it states something the code contradicts", "report bugs and security problems, skip naming style and patterns the team uses on purpose".',
            'The docs add two small rules that help here. Tell Claude what to do instead of what not to do (their example turns "do not use markdown" into "write smoothly flowing prose paragraphs"). And give the reason behind an instruction: a rule with its purpose lets the model generalize to cases you did not list. For a review prompt that means a list of categories to report, a short list of categories to skip, and one sentence on why (for example "developers read every comment, so noise costs them time").',
          ],
        },
        {
          heading: "Severity needs anchors",
          paragraphs: [
            'Words like "serious" and "important" have no fixed boundary, so the same issue lands on different levels in different runs. Define each level by what it means for the system (for example "data loss or security exposure", "wrong result in a normal case", "cosmetic") and add one concrete sample per level. The docs recommend examples as one of the most reliable ways to steer output, and a sample per level is that advice applied to severity.',
            "A related trap: confidence and severity are different things. Confidence says how sure the model is that a finding is real. Severity says how much it matters if it is real. A confidence threshold does not repair vague severity definitions, and it does not tell the model which categories to leave out.",
          ],
        },
        {
          heading: "False positives and trust",
          paragraphs: [
            "A review that reports many findings nobody agrees with teaches its readers to skim. Once they skim, they also skip the accurate findings. This is the reasoning behind the exam's advice: if one category is noisy, pause or exclude that category and keep the reliable ones running. That restores trust quickly while you write better criteria for the noisy category and bring it back when it is precise enough.",
            "Better criteria with examples are still the long-term fix, but they take time. When a question gives the team a deadline of days, the quick action that stops the damage is to take the noisy category out, not to rewrite its prompt. The docs for Claude Code give a similar picture on the project side: stable context that every session loads (the memory file CLAUDE.md) is the place for team conventions, so a reviewer that loads it can know which patterns are accepted here.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            'Adding "be careful" or "only report real issues". It sounds like a rule but does not define one.',
            "Leaving a noisy category on and telling developers to ignore it. They will ignore the good findings as well.",
            "Setting a fixed cap such as five comments per review. On a large change it hides real bugs, and low-value comments can still fill the slots.",
            "Turning off every category because one is noisy. That loses the findings people value.",
            "Writing criteria that name only what to include. For extraction and review, the exclusions (analyst speculation, deliberate team patterns) are often where the errors come from.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A review bot is told "flag issues, but be conservative". It comments on variable names, on a deliberate retry pattern and, once in a while, on a real race condition. Developers begin to close every comment without reading. The race condition is merged.',
            'The first step is to stop the noise: switch off the style and pattern comments, so that the remaining categories (bugs, security) are the only output. The second step is the prompt. It now says what to report ("a possible race condition, a missing authorization check, a result that differs from what the function name promises"), what to skip ("naming and formatting, retry patterns documented in CLAUDE.md") and how to rate the findings, with one short code sample per level. The word "conservative" can go, because the criteria now do its job.',
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Examples (4.2) are the second tool when criteria alone leave borderline cases open: criteria say where the line is, examples show cases on both sides of it. A schema (4.3) fixes the shape of the output but not what counts as a finding. Validation loops (4.4) catch format errors, and human review routing (5.5) catches what the prompt cannot make reliable.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Write a small review prompt, run it on a fixed set of code snippets, and cut its false positives by replacing vague wording with categories and severity anchors.",
      minutes: 40,
      outcomes: [
        "See how a vague instruction behaves across repeated runs",
        "Write categorical criteria with exclusions and a reason",
        "Anchor severity levels with a concrete sample per level",
      ],
      steps: [
        {
          action:
            "Collect six short code snippets in one file: two with a real bug or security problem, two with only style issues (naming, formatting) and two with a deliberate pattern, such as a retry loop with a comment explaining it. Write down for each one what a good review should say.",
          why: "You need a fixed test set with the right answers before you can tell whether a prompt change helps.",
          expected:
            "A file with six snippets and a short answer key listing which ones should and should not be flagged.",
          hint: "Keep the snippets under fifteen lines each, so the model's output is easy to compare.",
        },
        {
          action:
            'Write a first prompt: "Review this code and flag issues, but be conservative." Send all six snippets through the Messages API, three runs each, and note which snippets are flagged in each run.',
          why: "This is the baseline. A vague instruction usually flags the style snippets or flips between runs.",
          expected:
            "A table of snippets by run. At least one snippet is flagged in some runs and not in others, or a style snippet is flagged.",
          hint: "Use the same model and settings for all runs, and keep the user message identical except for the snippet.",
        },
        {
          action:
            "Rewrite the prompt with criteria: the categories to report, the categories to skip, and one sentence on why. Remove the word conservative. Run the same eighteen calls again.",
          why: "Criteria define the line the model could not see before.",
          expected:
            "The style and deliberate-pattern snippets are no longer flagged, and the two real problems still are.",
          hint: 'State the skip list in positive terms where you can, for example "comment only on bugs and security problems" before the list of exclusions.',
        },
        {
          action:
            "Add a severity field with three levels. Define each level by its effect on the system and add one short code sample per level. Run the two real-problem snippets five times each and compare the severities.",
          why: "Anchors make the same issue land on the same level each time.",
          expected:
            "The two snippets get a stable severity across the five runs. Compare with a version that uses only the words high, medium and low.",
          hint: "If the levels still flip, check whether your definition leaves a gap between two levels, and tighten the wording of the boundary.",
        },
        {
          action:
            "Optional: add a seventh snippet that falls in a category you did not list. Check what the model does and decide whether the criteria need a new line, an exclusion or an example.",
          why: "Real inputs always include cases your list did not foresee.",
          expected:
            "A decision you can explain: the case is reported, skipped or flagged for a person, and the prompt says which.",
          hint: "Write the decision into the prompt as a criterion, then run it again to see that the other six results did not change.",
        },
      ],
    },
  },
  "4.2": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "Few-shot (or multishot) prompting means putting a handful of worked examples into the prompt. The prompting docs call examples one of the most reliable ways to steer Claude's output format, tone and structure, and say that a few well-crafted examples improve accuracy and consistency.",
            "Use them when instructions alone give inconsistent output. Describing a format again in more words usually does not fix it. Showing the target does: the model sees a concrete pattern instead of interpreting a description.",
          ],
        },
        {
          heading: "What makes a good example set",
          paragraphs: [
            "The docs name three properties. Examples should be relevant (they mirror your real use case closely), diverse (they cover edge cases and vary enough that Claude does not pick up an unintended pattern) and structured (wrapped in example tags, with several inside an examples tag, so Claude can tell them from instructions).",
            "On the number, the docs say three to five examples give the best results. The Exam Guide suggests two to four targeted ones. Do not memorize either number: both say a few, chosen with care. The docs also point out that you can ask Claude to evaluate your examples for relevance and diversity, or to generate additional ones from your first set.",
          ],
        },
        {
          heading: "Where examples pay off most",
          paragraphs: [
            "Clear cases do not need much help. The value is in the borderline ones, where two rules seem to apply or the correct choice depends on context. For such a case, an example that shows the input, the choice made and the reason the alternatives were rejected gives the model a way of deciding that can carry over to similar inputs. The exam's questions lean on this, and it is the practical advice behind it: examples that show reasoning help more than examples that show only a result. Treat the reasoning part as good practice from the exam material, not as a statement in the cached docs.",
            "Three situations come up again and again. First, output format: when a report has to contain location, issue, severity and suggested fix in a fixed layout, a few sample reports in that layout are more effective than a longer description. Second, acceptable versus problematic: include code that looks suspicious but is fine, next to code with a real issue, so the model learns where the line runs. Third, varied sources: for extraction from documents, show inputs with different structures (a table and a delivery described in running text, citations inline versus in a bibliography), so the model knows what to extract from the unfamiliar layout instead of returning an empty field.",
          ],
        },
        {
          heading: "Examples or more rules?",
          paragraphs: [
            "When output stays inconsistent, the instinct is to add another rule. Every rule creates new boundary cases, and the model still has to decide when two rules seem to apply. Examples show the decision. A useful order is: write clear criteria first (4.1), test, and add examples for the cases that still vary.",
            "Examples are not always the answer. If the failure is a structural one that must never happen (a missing field, a wrong type), a schema in a tool (4.3) enforces it, while examples only make it less likely. If the information is not in the document at all, no example can extract it.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Ten near-identical examples. The model picks up what they have in common, including accidents such as the same length or the same first word.",
            "Only clear cases. They teach nothing the instructions did not already say.",
            "Examples that contradict the instructions. The model has to choose, and you cannot predict which it follows.",
            "Examples without markup. Without example tags the model may treat an example as part of the task, or the other way round.",
            "Treating examples as a replacement for checking. They raise consistency, but they do not remove the need to measure on a test set.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'A pipeline extracts line items from supplier documents. Most documents have a table of items, and the extraction works. A minority describe the delivery in sentences ("two pallets of bolts and one box of washers"), and for those the items field comes back empty. The instructions mention both layouts, and rewording them changes nothing.',
            "The missing piece is a demonstration. Add two or three examples, each in example tags: one table, one prose delivery, and one document that mixes them. Each shows the expected output in the exact format. Making the field nullable would have hidden the failure, a retry would only tell the model that something is missing without showing where to find it, and extra rules do not show what a prose delivery looks like when it is extracted correctly.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Explicit criteria (4.1) and examples work together: criteria give the rule, examples show its edges. For structured output (4.3), examples show how to fill the schema in unusual cases, while the schema itself guarantees the shape. In a validation loop (4.4), a failed case that keeps recurring is a good candidate for a new example.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Take a task that a plain instruction does inconsistently, add a small set of examples in example tags, and measure what changes.",
      minutes: 45,
      outcomes: [
        "Find the inputs where instructions alone are inconsistent",
        "Write relevant and varied examples with the reasoning for each choice",
        "See how near-identical examples can teach an accidental pattern",
      ],
      steps: [
        {
          action:
            'Pick a small task with an ambiguous middle, for example sorting support messages into billing, bug, feature request or other. Write ten test messages: four clear ones and six borderline ones (for example "the invoice page crashes when I click download"). Write down the answer you expect for each.',
          why: "Without an answer key you only have an impression of whether the prompt improved.",
          expected: "A file with ten messages and the expected label for each.",
          hint: "Decide on a rule for the borderline cases before you look at the model's output, otherwise you will adjust the key to the answers.",
        },
        {
          action:
            "Write instructions only (labels and a one-line definition each) and run all ten messages three times. Record how many labels match the key and how many messages change label between runs.",
          why: "This is the baseline, and it shows which messages are unstable.",
          expected: "Clear messages are stable. Some borderline ones change label or miss the key.",
          hint: "Ask for the label in a fixed format, such as one word, so you can compare the runs by script.",
        },
        {
          action:
            "Add four examples inside an examples tag, each in its own example tag. Choose two borderline cases with a short line on why the label won over the alternative, plus one clear case and one case that belongs to other. Run the ten messages three times again, but do not use the test messages as examples.",
          why: "Relevant and varied examples teach the model how you decide, and keeping the examples out of the test set keeps the measurement honest.",
          expected:
            "More labels match the key and fewer messages change between runs. Look at which borderline messages are still wrong.",
          hint: "If a message is still wrong, ask which of your examples comes closest, and whether it points the right way.",
        },
        {
          action:
            "Replace the four examples with four near-copies of one case (same label, same sentence shape, only the product name changes). Run the test set again and compare.",
          why: "This shows what the docs mean by an unintended pattern.",
          expected:
            "The model leans toward the label of the repeated case, even for messages where it does not fit.",
          hint: "Look at the mistakes: do they share a word or a structure with the repeated example?",
        },
        {
          action:
            "Optional: ask Claude to review your four good examples for relevance and diversity and to propose two more. Add them only if they cover a case your set misses, and rerun the test.",
          why: "The docs suggest this as a way to improve a set.",
          expected:
            "A decision for each proposed example, with the test result that justifies keeping or dropping it.",
          hint: "Keep the ten test messages unchanged, so the numbers stay comparable between versions.",
        },
      ],
    },
  },
  "4.3": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "When a program has to read the model's answer, free text is a problem: you must parse it, and the format changes from run to run. The reliable way to get data in a fixed shape is to define a JSON schema and let the model fill it. With the Messages API you do this through a tool: the schema is the tool's input_schema, and the data you want is the input of the tool call. With the Agent SDK you pass the schema in the output format option and read the validated result from a structured_output field.",
            "The prompting docs name this route when they discuss moving away from prefilled responses: structured outputs are designed to constrain Claude's responses to a given schema, and for classification you can use a tool with an enum field that holds your valid labels. Prefilling the reply with an opening brace is not a way to get JSON any more: on the newer models a prefilled last assistant turn returns a 400 error.",
          ],
        },
        {
          heading: "What a schema guarantees, and what it does not",
          paragraphs: [
            'Without strict mode, a tool input is only likely to match your schema. The strict tool use docs list the kinds of failure: a wrong type (the string "2" instead of the number 2) or an omitted required field. Setting strict: true on the tool definition constrains the model\'s token sampling to schema-valid output, so the input follows the schema and the tool name is always valid.',
            "That is a guarantee about structure. It says nothing about meaning. A number can be in the right field and still be wrong, line items can fail to add up to the total, and a date can be perfectly formatted and invented. Check meaning in your own code (for example sums against totals) or with a validation loop (4.4). The SDK adds one more rule of its own: a result counts as successful only when its subtype is success and a structured_output value is present. Other outcomes, such as error_max_structured_output_retries, are failures you must handle.",
          ],
        },
        {
          heading: "Choosing tool_choice",
          paragraphs: [
            "The tool_choice parameter has four settings. auto lets Claude decide whether to call a tool, and it is the default when tools are given. any means Claude must use one of the tools but picks which. tool forces one named tool. none prevents tool use.",
            "The decision follows the situation. If a prose answer is acceptable, auto is fine. If every response must be structured and the document type is unknown (an invoice, a credit note, a delivery note, each with its own schema), any guarantees a call and leaves the choice of schema to the model. If one particular extraction must run first, force that tool. If a conversation needs both chat turns and structured steps, require a tool only on the step that needs it and leave the chat turns on auto. Note that with any or tool the API prefills the assistant message, so the model writes no explanation before the tool call.",
            "Check your model, because this is where the docs differ from the exam. The define-tools page says Claude Opus 5.5, Claude Sonnet 5.5, Claude Fable 5.1 and Claude Mythos 5.1 return a 400 error for any and tool, and manual extended thinking does not allow them either. For those models the docs recommend auto together with strict tool use, or structured outputs when you need a fixed JSON shape. Where forced tool use is supported, combining any with strict: true guarantees both that a tool is called and that its input follows the schema.",
          ],
        },
        {
          heading: "Schema design: optional, unclear and other",
          paragraphs: [
            "A required field is a demand. If the source does not contain the value, the model is pushed to produce something anyway, and a plausible guess is worse than an empty field. The SDK docs give the matching tip: if the task might not have all the information your schema requires, make those fields optional. In practice that means a field that the document may lack is optional or nullable, and null then means not found.",
            'Enums have the same problem. A closed list pushes the model to pick the nearest value even when none fits. Keep your categories for reporting, add "other" together with a detail text field for types outside the list, and add "unclear" for cases where two listed values both seem to fit. "Other" and "unclear" are different signals: the first says the list is incomplete, the second says the document is ambiguous. A status field can also carry the reason a value is missing (for example exempt versus not found), so downstream code does not have to guess from a null.',
            "Keep schemas focused. The SDK docs warn that deeply nested schemas with many required fields are harder to satisfy, and that ambiguous prompts make it harder for the agent to know what to output.",
          ],
        },
        {
          heading: "Normalization still belongs in the prompt",
          paragraphs: [
            "The schema fixes the shape, not the cleaning. If suppliers write dates as 4/3/26 or 3 April 2026, a string field accepts both. Say in the prompt how to normalize: the date format you want, how to write amounts and which country conventions apply. Where a rule depends on context, such as day-month order by supplier country, state the rule and say what to do when conventions are mixed (for instance, set the value to null and flag the document for review). A parser that runs after extraction cannot repair this, because it only sees the already converted value.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Marking every field required so that nothing is missing. It produces invented values.",
            "Trusting a valid schema as proof of correct data.",
            "Relying on auto when every response must be structured. The model may answer in prose.",
            "A closed enum with no way out. New categories get forced into the nearest value.",
            "Putting a human-readable summary into a schema. It adds effort without benefit, since a person reads it, not a program.",
            "Using a status string inside an ID field (such as a marker text in vat_id). Use a separate field for the status.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "An invoice extractor has a required due_date field. Most invoices state it. One does not, and the model returns the invoice date plus thirty days. The date is valid, the schema is satisfied, strict mode is on, and the value is false.",
            'Making due_date nullable is the repair, because the model can now say the date is missing. Adding the sentence "do not invent values" to the prompt helps little while the schema still demands a value, and a retry cannot find a date that is not in the document. Add a check in your own code that a null due_date goes to a person, and the failure becomes a signal rather than a silent error.',
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Tool definitions (2.1) explain how the schema and description reach the model. Validation and retry (4.4) deal with the meaning errors a schema cannot catch. Batch processing (4.5) runs many extractions at lower cost, and confidence and review routing (5.5) decide which results a person should check.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Build a small invoice extractor with a tool schema, then show what required fields, tool_choice and strict mode each do, and what none of them can do.",
      minutes: 55,
      outcomes: [
        "Define an extraction tool and read the data from the tool call",
        "See a required field produce an invented value, and fix it with a nullable field",
        "Separate structure guarantees from meaning checks you must write yourself",
      ],
      steps: [
        {
          action:
            "Write six short invoices as text. Make one without a due date, one with line items that do not add up to the total, and one that is not an invoice (a delivery note). Define an extract_invoice tool whose input schema has supplier, invoice_date, due_date (required), line_items and total.",
          why: "The test set contains the cases that break naive schemas.",
          expected: "Six text files and a tool definition with a JSON schema as input_schema.",
          hint: "Give every field a short description. The model reads it, as it reads the tool description.",
        },
        {
          action:
            "Call the Messages API with tool_choice auto and read the tool_use block for each document. Count the runs where the model answers in plain text instead of calling the tool.",
          why: "auto allows a text answer, so structured output is not guaranteed.",
          expected:
            "Some documents may return text, especially the delivery note. For the invoice without a due date, look at the due_date value.",
          hint: "Check the content blocks by type. If your model rejects forced tool use, stay on auto and use the strict setting in the next steps.",
        },
        {
          action:
            "Make due_date optional and nullable. Add an enum field document_type with invoice, credit_note, other and unclear, plus a short other_detail text field. Rerun all six documents.",
          why: "The model now has a legitimate way to say that something is missing, new or ambiguous.",
          expected:
            "The invoice without a due date returns null, the delivery note is typed other with a detail, and nothing is invented.",
          hint: "Tell the model in the prompt what null means (not found in the document), so it does not use an empty string instead.",
        },
        {
          action:
            "Set strict to true on the tool and rerun. Then, if your model supports it, compare tool_choice any with auto and note the difference. If it returns a 400 error, read the error and the define-tools page and record which model setting caused it.",
          why: "Strict mode guarantees the structure of the input, and any guarantees that a tool is called. Not every model allows any.",
          expected:
            "All inputs match the schema. You know whether your model allows forced tool choice, and why.",
          hint: "Strict mode has limits on the JSON Schema it supports. If the request is rejected, simplify the schema first.",
        },
        {
          action:
            "Write a check in code: the line items must add up to the total, and a null due_date goes into a review list. Run it on the six results and print which documents need a person.",
          why: "A valid schema says nothing about meaning. This step shows that you must check it separately.",
          expected:
            "The document whose items do not add up is flagged although its schema is valid, and the invoice without a due date lands in the review list.",
          hint: "Compare amounts with a small tolerance and decide what to do about rounding.",
        },
      ],
    },
  },
  "4.4": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "A schema (4.3) keeps the output well formed, but a result can be well formed and still wrong. A validation loop is the code around the model call that checks the result, and when it fails, sends the model back to fix it. The loop has three parts: a check that produces specific error messages, a follow-up request that carries those messages, and a limit on how often you repeat.",
            "The Agent SDK docs describe the same idea inside the SDK. Structured output generation can fail when the agent cannot produce valid JSON for the schema. The agent tries to fix validation errors, and if it hits its retry limit the run ends with the subtype error_max_structured_output_retries. So even the built-in mechanism has a limit and a failure outcome that your code must handle.",
          ],
        },
        {
          heading: "Syntax errors and semantic errors",
          paragraphs: [
            "Syntax errors are about the shape: a missing field, a wrong type, invalid JSON. Strict tool use removes them (see 4.3). Semantic errors are about meaning: the values are in the right fields, but the line items do not add up to the total, a value sits in the wrong field, or a date is invented. Nothing in the schema can catch these, because the schema has no idea what the numbers stand for. They need a check that you write: arithmetic, cross-field rules, comparison with a second source.",
            "You can also design the output so that errors show themselves. Ask the model to return the total stated in the document next to a total it calculated from the items, and compare the two in code. If the source contradicts itself, a conflict flag lets the model say so instead of silently choosing one version. This is design advice from the exam material, not a statement of the cached docs, but it follows from the same principle: make the model's uncertainty visible as data.",
          ],
        },
        {
          heading: "Retry with feedback",
          paragraphs: [
            'A useful retry sends everything the model needs to correct itself: the original document, the failed result and the specific validation errors ("line_items sum to 412.50, stated total is 421.50"). A bare "try again" gives no information, so the model has nothing to change and often repeats its answer.',
            "In an API loop you build this as an ordinary conversation: keep the first request, append the failed answer as an assistant turn, and add a user turn with the errors. The conversation then carries the history, in the same way as the agentic loop in 1.1. Always set a maximum number of attempts and decide in advance what happens when it is reached.",
          ],
        },
        {
          heading: "When a retry cannot help",
          paragraphs: [
            "A retry can fix what the model could have done correctly with a better pointer: a wrong format, a mis-read field, a missing section it overlooked. It cannot supply information that is not in the input. If the due date is not in the document, or the value sits in another document that you never provided, the tenth retry fails like the first one, or worse, it invents a value to satisfy the check.",
            'So classify the failure before you retry. If the error means "the value is not in the source", stop and report the field as missing (a nullable field plus a status, as in 4.3) or fetch the other document. The SDK docs give the same pointer from the other side: if the task might not have all the information your schema requires, make those fields optional.',
          ],
        },
        {
          heading: "Learning from the loop",
          paragraphs: [
            "A loop that only fixes single results throws away information. Add a detected_pattern field to each finding, such as the code pattern that triggered it. When developers dismiss findings, you can group the dismissals by pattern and see which patterns create false positives. Those groups tell you which exclusion or example to add to the prompt (4.1, 4.2). This field is a practical suggestion from the exam material.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Retrying again and again when the value is not in the source.",
            'Retrying with a message such as "that was wrong, try again", without the failed output and the errors.',
            "Believing the schema catches a total that does not match its items.",
            "Retrying without a limit. Cost and delay grow, and a stuck loop looks like a slow success.",
            "Treating a passed check as proof. A check only covers what it tests: an invented date that is correctly formatted passes a format check.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            'An extractor returns an invoice whose line items sum to 412.50 while the stated total is 421.50. The schema is satisfied. Your arithmetic check fails, and the loop sends back the invoice text, the first result and the message "items sum to 412.50, stated total 421.50: re-read the line items and the total". The model finds that it dropped one line and returns a corrected result that passes.',
            "On a second invoice the check fails because the due date is null, and the loop retries three times. Each answer is null or invented. The cause is that the document has no due date. The right design recognizes this case up front: a null due_date is valid, goes into a review list, and never triggers a retry.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Structured output (4.3) provides the shape that the loop checks. Multi-pass review (4.6) is the same idea at a larger scale: an independent look at the result. Human review routing (5.5) takes over where automatic checks end, and error handling across agents (5.3) covers failures that happen in tools rather than in the model's output.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Add a validation and retry loop to a small extractor, and show where the loop fixes an error and where it must stop.",
      minutes: 45,
      outcomes: [
        "Write a semantic check that the schema cannot do",
        "Send a retry that carries the document, the failed result and the specific errors",
        "Recognize a failure that a retry cannot fix and route it instead",
      ],
      steps: [
        {
          action:
            "Reuse or write a small extractor with a tool schema for invoices: supplier, due_date (nullable), line_items and a stated_total. Prepare four invoice texts: one correct, one where an item is easy to overlook, one where the stated total does not match its items in the source itself, and one with no due date.",
          why: "Each text exercises a different path through the loop.",
          expected: "Four texts and an extractor that returns a tool call for each of them.",
          hint: "Add a field calculated_total to the schema, so the model reports its own sum next to the stated one.",
        },
        {
          action:
            "Write the check in code: the sum of the line items must match the stated total (with a small tolerance), and the calculated and stated totals must agree. Return a list of error messages that name the fields and the numbers. Run it on the four results.",
          why: "This is the part the schema cannot do.",
          expected:
            "The correct invoice passes. At least one of the others produces a specific error message.",
          hint: 'A message such as "items sum to 412.50, stated total is 421.50" is more useful than "total mismatch".',
        },
        {
          action:
            "Write the retry: append the failed answer as an assistant turn and a user turn with the original text and the error messages. Allow at most two retries. Run it on the invoices that failed and print the number of attempts.",
          why: "The model needs the document and the errors to correct itself.",
          expected: "The invoice with the overlooked item is fixed in one retry.",
          hint: "Compare with a retry that only says to try again, and note whether the second answer changes.",
        },
        {
          action:
            "Run the invoice whose source total is wrong and the invoice without a due date through the loop. Watch what happens after each retry.",
          why: "Some failures come from the source, and more attempts cannot fix them.",
          expected:
            "The loop hits its limit, or the model invents a value. You see that retrying does not create missing information.",
          hint: "Look at what the model returns on attempts two and three: is it a better answer or a guess that satisfies the check?",
        },
        {
          action:
            "Change the loop: a null due_date is valid and goes into a review list, and a source conflict is reported with a flag instead of being retried. Print a summary of fixed, flagged and review-listed invoices.",
          why: "Classifying the failure before retrying saves calls and keeps invented values out of your data.",
          expected:
            "No retry is spent on a missing value, and every invoice ends in exactly one of three groups.",
          hint: "Decide the group from the error type, not from the attempt number.",
        },
      ],
    },
  },
  "4.5": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "The Message Batches API processes many Messages requests asynchronously. You submit a batch, the system processes each request independently, and you poll for the status and read the results when processing has ended. All usage is charged at 50 percent of the standard API prices, for input tokens, output tokens and special tokens.",
            "The price is the benefit, and the trade-off is time. The docs say most batches finish in less than an hour, but you can only count on the limit: batches expire if processing does not complete within 24 hours. There is no latency guarantee below that. Processing can also slow down with demand and with your request volume, and in that case more requests may expire.",
          ],
        },
        {
          heading: "Deciding between batch and synchronous",
          paragraphs: [
            "Ask whether anything is waiting for the result. Work that can wait fits a batch: the docs list large-scale evaluations, content moderation, data analysis and bulk content generation. In the exam's terms: nightly reports, weekly audits, bulk test generation. Work where a person or a pipeline step waits fits the synchronous API, such as a check that blocks a merge, or an interactive answer.",
            "A mixed workload gets both. The quick, blocking part runs synchronously and the heavy background part goes to a batch. When a question mentions a service level agreement, add up the delays: the time until your next submission plus up to 24 hours of processing must fit inside the agreed window. If it does not, a batch cannot be promised for that window, whatever the average speed is.",
          ],
        },
        {
          heading: "How a batch is built and read",
          paragraphs: [
            "Each request in a batch has a custom_id (1 to 64 characters: letters, digits, hyphens and underscores, unique within the batch) and the same params you would send to the Messages API. A batch is limited to 100,000 requests or 256 MB, whichever comes first. Almost any Messages request can be batched, including vision, tool use, system messages, multi-turn conversations and extended thinking. A few parameters (stream, speed and max_tokens set to 0) are not supported.",
            "When processing has ended, every request has one of four results: succeeded, errored, canceled or expired. You are not billed for errored, canceled or expired requests. The docs state the point about order twice: results are not guaranteed to come back in the order of the requests, so use meaningful custom_id values to match results to requests. Results are available for 29 days after the batch was created.",
          ],
        },
        {
          heading: "Handling failures",
          paragraphs: [
            "The failure of one request does not affect the others. So after a run, read the result type for each custom_id, collect the ones that did not succeed and submit only those in a new batch, with the cause fixed. An errored request that was invalid needs a corrected request. A request that expired can be resubmitted as it is. For a document that was too long, the fix is to split it, and give each part its own custom_id.",
            "A submitted batch cannot be modified. If something is wrong, cancel it and submit a new one. After a cancel the status is canceling for a while, and the ended batch may contain partial results for requests that were processed before the cancellation. The docs' practical advice for avoiding all this: dry run a single request shape with the Messages API to catch validation errors, and break very large datasets into several batches for manageability. The exam adds the same idea: tune the prompt on a small sample first, so that the first-pass success rate is high and you pay for fewer resubmissions.",
          ],
        },
        {
          heading: "Batches and tools",
          paragraphs: [
            "The docs say tool use is supported in batches, including all server tools such as web search, web fetch and code execution. The batch worker runs the same server-side loop and runs more iterations per turn than a synchronous request before it returns pause_turn. If a result comes back with pause_turn, the turn did not finish, and you continue it with a follow-up request.",
            "The limit that the exam targets concerns your own client-side tools. With a client-side tool, the model asks for a call, your code runs it, and the result goes back in a second request. A batch is submitted once and processed on the server, so your code cannot run a tool in the middle of a request. The docs do not state this sentence in this form. It follows from how the two kinds of tools work (see 1.1), so check the wording of an exam option against the situation: a multi-step flow that needs your own tool results between steps does not fit one batch request.",
          ],
        },
        {
          heading: "Caching in a batch",
          paragraphs: [
            "Prompt caching works in a batch, but hits are best effort, because batch requests can be processed concurrently and in any order. Since batches can take longer than five minutes, the docs suggest the one-hour cache duration when many requests share the same context.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Using a batch for a step that blocks a merge or a user. There is no latency guarantee.",
            "Reading the results in the order of submission. Match them by custom_id.",
            "Resubmitting the whole batch because a few requests failed.",
            "Sending the whole set with a prompt that nobody tested on a sample.",
            "Promising an SLA of a few hours based on the typical one-hour processing time.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A team moves its pull-request check to the batch API to save half of the cost. The check blocks the merge button. Most runs finish in minutes, a few take hours, and one night the batch expires after 24 hours. Developers wait, and the team falls back to merging without the check.",
            "The saving was real, but the workload was wrong. The blocking check goes back to the synchronous API. The batch API suits the nightly full-repository audit that nobody waits for. That job gets a custom_id per file, a sample run to tune the prompt, and a second batch for the files that errored.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Structured output (4.3) and validation (4.4) fit well with batches, because the checks run after the results arrive and failed items go into a follow-up batch. Context topics (5.1) matter when requests carry long shared prefixes. For CI work in Claude Code, running claude with the -p option in a loop is a different mechanism from the Batches API: it fans out ordinary calls.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Submit a small batch, match its results by custom_id, resubmit only the failures, and do the arithmetic for a latency requirement.",
      minutes: 40,
      outcomes: [
        "Create a batch with meaningful custom_id values and read its results",
        "Resubmit only failed requests with the cause fixed",
        "Decide in writing which of three workloads may use a batch",
      ],
      steps: [
        {
          action:
            "Dry run one request with the normal Messages API for a simple task, such as summarizing a short text in one sentence. Then build a batch of ten requests with ids such as doc-001 to doc-010. Make one request invalid on purpose (for example a missing max_tokens).",
          why: "A single synchronous dry run catches validation errors cheaply, and the invalid request gives you a failure to handle.",
          expected: "The dry run works, and the batch is created with ten requests and a batch id.",
          hint: "Keep custom_id values meaningful (for example the file name) so you can read the results without a lookup table.",
        },
        {
          action:
            "Poll the batch status until processing has ended, then read the results. Print, for each custom_id, the result type. Compare the order of the results with the order of your requests.",
          why: "You see that results are matched by id, not by position, and that failures come as ordinary results.",
          expected:
            "Nine succeeded and one errored result. The order may differ from your submission.",
          hint: "Do not poll more often than needed; the batch may take minutes. Check the counts in the status object.",
        },
        {
          action:
            "Build a second batch from only the failed custom_ids, with the cause fixed. Merge the results of both batches into one table by custom_id.",
          why: "Resubmitting only failures saves cost and time.",
          expected: "The second batch holds one request, and the table has ten succeeded results.",
          hint: "Keep the original requests in a dictionary by custom_id, so that you can rebuild a failed request.",
        },
        {
          action:
            "Write a short decision table for three workloads: a check that blocks a merge, a nightly audit of 5,000 files and a weekly report. For each, say batch or synchronous and why, using the 24-hour limit and the 50 percent price.",
          why: "The exam asks you to choose by the workload, not by the price.",
          expected:
            "Three decisions, each with a one-sentence reason that mentions whether anyone waits for the result.",
          hint: "Add one more case with an SLA of 30 hours and your next batch submission 6 hours away, and compute whether a batch fits.",
        },
        {
          action:
            "Optional: add a cache_control block on a long shared system prompt in all requests of a new batch and compare the cache usage numbers in the results with an uncached run.",
          why: "The docs say cache hits in a batch are best effort.",
          expected:
            "Some requests show cache reads and others do not. You can explain why the numbers vary.",
          hint: "Use the one-hour cache duration the docs suggest for batches.",
        },
      ],
    },
  },
  "4.6": {
    deepDive: {
      checked: CHECKED,
      sections: [
        {
          heading: "What you need to know",
          paragraphs: [
            "When an instance writes something, its context still holds the reasoning that led to it: the assumptions, the options it rejected, the decisions it already made. Asked to review the result in the same session, it starts from that reasoning, so it is less likely to question the decisions that produced it. A second instance, started fresh, sees only what you give it.",
            "The Claude Code docs say it directly: a fresh context improves code review because Claude will not be biased toward code it just wrote. They describe a reviewer running in a fresh subagent context that sees only the diff and the criteria you give it, not the reasoning that produced the change, and so evaluates the result on its own terms.",
          ],
        },
        {
          heading: "Independent review in practice",
          paragraphs: [
            "The docs show two ways. In the Writer/Reviewer pattern, session A implements and session B, a fresh session, reviews the implementation; the findings go back to session A to be addressed. In the adversarial review step, you tell Claude to use a subagent to review the diff against a plan, with a prompt that names the work, the plan to check it against and what counts as a finding. Because the reviewer is a subagent, the implementing session receives the gaps directly and can fix them and run the review again. The bundled /code-review skill does the same for a correctness check of the current diff.",
            "The same principle exists for other work: one Claude writes tests and another writes code to pass them. The common point is separation. Whoever grades should not be the one who produced the work.",
          ],
        },
        {
          heading: "Why more thinking does not replace a second instance",
          paragraphs: [
            "It is tempting to ask the same session to review its own code more carefully, or to switch on extended thinking and let it check itself. Both keep the reasoning that produced the code in the context. More effort in the same context deepens the same line of thought. It does not give the fresh view that a separate instance has. The docs' reasoning is about bias toward code the session just wrote; the exam applies it to self-review and to extended thinking. The cached docs do not discuss extended thinking in this connection, so treat that application as exam material.",
          ],
        },
        {
          heading: "Splitting a large review",
          paragraphs: [
            "One pass over a very large change dilutes attention. Details in the middle get less care, and the findings can contradict each other, for example one comment calling a pattern fine in a file while another comment elsewhere flags the same pattern. A better structure is a pass per file for local problems (a bug, a missing check, a wrong edge case) and then a separate pass for how the files interact: changed interfaces, data that flows between modules, assumptions that one file makes about another. This structure is advice from the exam material, not a statement of the cached docs.",
            "The cached docs do support the mechanism that makes it practical. Subagents isolate high-volume work: the verbose output stays in the subagent's context and only a summary returns. You can run several subagents in parallel for independent areas.",
          ],
        },
        {
          heading: "Telling the reviewer what matters",
          paragraphs: [
            "The docs warn about a side effect. A reviewer that is asked to find gaps will usually report some, even when the work is sound, because that is what it was asked to do. Chasing every finding leads to over-engineering: extra abstraction layers, defensive code and tests for cases that cannot happen. So the review prompt should say what counts: only gaps that affect correctness or the stated requirements, and treat the rest as optional. The docs' sample prompt ends with the line: report gaps, not style preferences.",
            "This links to explicit criteria (4.1). A review prompt with categories, exclusions and severity is a better reviewer than a review prompt that only says to review. Asking the reviewer for a confidence value per finding lets you route: low-confidence findings go to a person and high-confidence findings are handled automatically. A confidence value is only useful when you have checked that it matches the real hit rate, for example against labeled examples.",
          ],
        },
        {
          heading: "Anti-patterns",
          paragraphs: [
            "Asking the author session to review its own work with a stricter prompt.",
            "Using extended thinking as a substitute for an independent reviewer.",
            "Reviewing a 30-file change in one pass.",
            "An open review request with no criteria. The reviewer fills the space with style remarks.",
            "Acting on every finding without judgment. Over-engineering is a failure mode of the review loop itself.",
          ],
        },
        {
          heading: "A worked failure",
          paragraphs: [
            "A session writes a rate limiter and is then asked to check it for bugs. It reads the code, confirms that the logic matches its own plan, and reports no problems. The plan, however, assumed that requests arrive one at a time. Two requests at once can both pass the check.",
            "A reviewer in a fresh subagent gets the diff and a prompt: check against the stated requirements, look for race conditions and report only gaps that affect correctness. It has no stake in the plan's assumption, so it asks what happens with concurrent requests and finds the gap. The implementing session receives the finding and fixes it. On a large change, the same reviewer would work file by file first and then look at how the middleware, the store and the endpoint code fit together.",
          ],
        },
        {
          heading: "How this connects to the neighbouring topics",
          paragraphs: [
            "Explicit criteria (4.1) define what the reviewer reports. Validation loops (4.4) check results with code, while a second instance checks them with judgment. Subagents (1.3) are the mechanism for a fresh context, and confidence routing (5.5) decides which findings need a person.",
          ],
        },
      ],
    },
    buildIt: {
      goal: "Compare a self-review with an independent review on a small piece of code that has a built-in flaw, then add a per-file and an integration pass.",
      minutes: 50,
      outcomes: [
        "See that a session reviewing its own code can miss what a fresh reviewer finds",
        "Write a review prompt that limits findings to what matters",
        "Run per-file passes and a separate integration pass on a multi-file change",
      ],
      steps: [
        {
          action:
            "In one session, ask Claude to write a small module of about 40 lines with a hidden trap in the requirements (for example a counter that must be safe for two callers at once, or a function that must handle an empty list). Do not mention the trap in the first message. Keep the session open.",
          why: "You need code that was produced with reasoning that is still in the context.",
          expected: "A working first version that may or may not handle the trap.",
          hint: "Pick a trap that is easy to overlook. Write it down for yourself before you start, so that you can judge the reviews fairly.",
        },
        {
          action:
            'In the same session, ask: "Review your code carefully for bugs." Note the findings and whether the trap is among them.',
          why: "This is the self-review baseline.",
          expected:
            "Often a short list of small points, and the trap is not found or is described as fine.",
          hint: "Try the request once more with extended thinking if your setup allows it, and note whether anything changes.",
        },
        {
          action:
            "Start a fresh session or a subagent that sees only the file and a review prompt: check against the stated requirements, report only gaps that affect correctness, no style remarks. Compare its findings with step 2.",
          why: "The reviewer does not carry the author's reasoning.",
          expected: "A shorter, more focused list that is more likely to contain the trap.",
          hint: "Give the reviewer the requirements as text, not the author's conversation.",
        },
        {
          action:
            "Remove the correctness-only line from the review prompt and run it again. Count the findings and sort them into correctness, style and speculative.",
          why: "You see the cost of an open prompt: a reviewer that was asked to find problems will find some.",
          expected: "More findings, and many of them are style or speculative.",
          hint: "Keep the sorted list: it is the material for the exclusions in your final prompt.",
        },
        {
          action:
            "Create three small files that depend on each other (for example a config reader, a service and an endpoint), with one mismatch between two of them. Run a per-file review for each, then a separate integration review that gets all three files and the question of how they interact.",
          why: "Local passes see local problems. The mismatch lives between files.",
          expected: "The per-file passes miss the mismatch, and the integration pass finds it.",
          hint: "Tell the integration pass to ignore single-file issues, so that it concentrates on interfaces and shared assumptions.",
        },
      ],
    },
  },
};
