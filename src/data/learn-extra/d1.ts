import type { TopicExtras } from "../../types";

const CHECKED = "2026-10-20";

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
            "Limits are a second, separate mechanism. The Agent SDK lets you cap the loop with max_turns (it counts tool-use turns only) and with a spend limit, max_budget_usd. When one is hit, the SDK ends with a result message whose subtype is error_max_turns or error_max_budget_usd, and there is no result text. The docs describe a budget as a good default for production agents. The trade-off: a limit protects you from a loop that never ends, but it can also stop a task halfway, so treat it as a safety net and check the result subtype rather than assuming success.",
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
};
