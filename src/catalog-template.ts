/* The template for an own catalog and the prompt that asks an AI to write one (Help page).
   The template must pass validateCatalogJson without errors: a test checks that. */

export const CATALOG_TEMPLATE = {
  id: "my-catalog",
  title: "My questions",
  description: "One or two sentences that appear on the start page.",
  createdAt: "2026-10-20",
  sourcesCheckedAt: "2026-10-20",
  basedOn: "Name of the material the questions are based on",
  scenarios: [
    {
      id: "s1",
      title: "Scenario title",
      description:
        "Optional background story that several questions share. It is shown as a collapsible box above the question.",
    },
  ],
  questions: [
    {
      id: "my-catalog-001",
      domain: "D1",
      scenario: "s1",
      question: "Which option is correct?",
      options: [
        "A believable but wrong option.",
        "The correct option.",
        "Another believable but wrong option.",
        "A third wrong option that fails for a different reason.",
      ],
      correct: [1],
      explanation:
        "Two to four sentences: why the correct option is right and what separates it from the most tempting wrong option.",
      optionExplanations: [
        "Why option A is wrong.",
        "Why option B is right.",
        "Why option C is wrong.",
        "Why option D is wrong.",
      ],
      source: {
        label: "Name of the document, chapter 2",
        url: "https://example.com/chapter-2",
        quote: "A short verbatim excerpt that supports the answer.",
      },
      docs: [
        {
          label: "Product documentation: topic",
          url: "https://example.com/docs/topic",
          quote: "A short verbatim excerpt from the documentation.",
        },
      ],
    },
    {
      id: "my-catalog-002",
      domain: "D2",
      question: "Which two statements are correct? (Select 2)",
      options: [
        "Wrong option.",
        "Correct option.",
        "Wrong option.",
        "Correct option.",
        "Wrong option.",
      ],
      correct: [1, 3],
      explanation: "Why both correct options are right.",
      optionExplanations: [
        "Why this option is wrong.",
        "Why this option is right.",
        "Why this option is wrong.",
        "Why this option is right.",
        "Why this option is wrong.",
      ],
      source: { label: "Name of the document, chapter 4" },
    },
  ],
};

export function catalogTemplateText(): string {
  return JSON.stringify(CATALOG_TEMPLATE, null, 2);
}

export function catalogPromptText(): string {
  return [
    "You are helping me write a question catalog for a learning app. Reply with ONE valid JSON file and nothing else: no Markdown code fence, no commentary.",
    "",
    "SOURCE MATERIAL",
    "Write the questions only from the material at the end of this message. Do not add facts that are not in it. For every question, put a short verbatim quote from the material into source.quote.",
    "",
    "RULES",
    "- Language of the questions: [LANGUAGE].",
    "- Number of questions: [NUMBER].",
    '- The app groups its statistics by the domains D1 to D5. If the material has five areas, use them. If not, define five topic groups yourself and list them in the "description" field of the catalog.',
    "- Spread the questions evenly over D1 to D5.",
    '- Every question describes a concrete situation and asks for the best answer ("most effective", "root cause", "best first step").',
    '- Each question has 4 options and exactly one correct option. For about 15 % of the questions use "Select 2": end the question with "(Select 2)", give 5 options and exactly two correct ones.',
    "- Wrong options must be believable and fail for different reasons. The correct option must not be the longest one. Vary the position of the correct option.",
    '- "correct" is a list of option positions counted from 0, for example [2].',
    '- "explanation": two to four sentences on why the correct option is right.',
    '- "optionExplanations": one short sentence per option, in the same order as "options". For the correct option say why it is right, for the others why they are wrong.',
    '- "source": label, quote, and url only if the material gives a real link. Never invent a link. Leave the url out otherwise.',
    '- "docs" is optional: use it for a second source such as product documentation, with the same fields as "source".',
    '- Ids: the catalog id uses lowercase letters, digits and hyphens. Question ids look like "<catalog id>-001", "<catalog id>-002" and are unique.',
    "- Keep every optional field of the template (scenarios, docs, createdAt, sourcesCheckedAt, basedOn) whenever you have the information. Use today's date for createdAt and sourcesCheckedAt.",
    "- Use exactly the structure of this template:",
    "",
    catalogTemplateText(),
    "",
    "SOURCE MATERIAL:",
    "[PASTE YOUR MATERIAL HERE]",
  ].join("\n");
}
