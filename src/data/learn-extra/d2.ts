import type { TopicExtras } from "../../types";

const CHECKED = "2026-10-20";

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
            'If a call is invalid, for example because a required parameter is missing, the docs say it usually means Claude lacked information. During development, add detail to the description. At run time you can return a tool_result with is_error true and a message such as "Missing required location parameter", and Claude will usually retry with the information filled in. The docs say it retries two to three times before it gives up. To remove invalid calls entirely, they point to strict tool use.',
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
};
