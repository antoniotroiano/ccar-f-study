/* Render helpers for screen tests: the whole App on a small test catalog. */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "./App";
import { makeFullCatalog, TEST_TASK_STATEMENTS } from "./test-helpers";
import type { Catalog } from "./types";

const SCENARIO_IDS = ["s1", "s2", "s3", "s4", "s5", "s6"];

export const TEST_SCENARIOS = SCENARIO_IDS.map((id) => ({
  id,
  title: `Scenario ${id}`,
  description: `About ${id}`,
}));

// 20 questions, 4 per domain, ids like d1-0
export const TEST_CATALOG = makeFullCatalog(4, {
  id: "test",
  title: "Test catalog",
  scenarios: TEST_SCENARIOS,
});

// 100 questions, 20 per domain: enough for an exam of 60, also from four scenarios
export const EXAM_CATALOG = makeFullCatalog(20, {
  id: "exam",
  title: "Exam catalog",
  scenarios: TEST_SCENARIOS,
});

export function renderApp(catalogs: Catalog[] = [TEST_CATALOG]) {
  return render(<App catalogs={catalogs} taskStatements={TEST_TASK_STATEMENTS} />);
}

// The exam setup is the "Mock exam" entry of the Practice menu
export const openMockExam = () => {
  fireEvent.click(screen.getByRole("button", { name: "Practice menu" }));
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "Practice" })).getByRole("link", {
      name: /^Mock exam/,
    }),
  );
};

// Mode, scenario exam and a new exam sit behind "Options" of the exam setup
export const openExamOptions = () =>
  fireEvent.click(screen.getByRole("button", { name: "Options" }));

// The two switches of a round sit behind "Options" on the round view
export const openRoundOptions = () =>
  fireEvent.click(screen.getByRole("button", { name: "Options" }));

// The focus of a round sits closed on its current choice; "Change" lists the choices
export const openFocus = () => fireEvent.click(screen.getByRole("button", { name: /Change$/ }));

// A place of the navigation (top bar, tab bar, "More" sheet) is a link
export const clickLink = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("link", { name }));

// A link of the top bar (always in the DOM; the tab bar has only some of the places)
export const clickSectionLink = (name: RegExp | string) =>
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "Sections" })).getByRole("link", { name }),
  );

// The Questions page (round setup) of the main catalog: Practice leads to the overview, its Questions tile to the page
export function openQuestionsPage() {
  clickSectionLink("Practice");
  fireEvent.click(within(screen.getByRole("main")).getByRole("link", { name: /^Questions/ }));
}

// A way to practise from the Practice overview (a tile)
export function openPracticeTile(name: RegExp | string) {
  clickSectionLink("Practice");
  fireEvent.click(within(screen.getByRole("main")).getByRole("link", { name }));
}

export const clickButton = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

// The back link of a screen: "Home" is also a tab in the bar at the bottom, so look inside main only
export const clickBackLink = (name: RegExp | string) =>
  fireEvent.click(within(screen.getByRole("main")).getByRole("button", { name }));

// The question dialog of the app (it replaced window.confirm). Its first button cancels, its last one confirms.
export const questionDialog = () => screen.getByRole("alertdialog");
export const noQuestionDialog = () => screen.queryByRole("alertdialog");

// Answers the open question and lets what follows the answer run
export async function answerQuestion(isConfirmed: boolean) {
  const buttons = within(questionDialog()).getAllByRole("button");
  const button = isConfirmed ? buttons[buttons.length - 1] : buttons[0];
  await act(async () => {
    fireEvent.click(button!);
  });
}

// the correct option of a test question has the text "option 0", a wrong one "option 1"
export const correctOption = () => screen.getByRole("button", { name: /option 0/ });
export const wrongOption = () => screen.getByRole("button", { name: /option 1/ });
