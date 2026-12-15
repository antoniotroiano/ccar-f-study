import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBackup } from "../backup";
import { catalogTemplateText } from "../catalog-template";
import { localDateString } from "../lib/dates";
import {
  KEY_IMPORTED,
  KEY_THEME,
  loadBackupInfo,
  loadHistory,
  loadSettings,
  saveBackupInfo,
  saveFlag,
  saveHistory,
  saveSettings,
} from "../storage";
import { BACKUP_RESTORED_MESSAGE, DOWNLOAD_STARTED_MESSAGE } from "../more-flow";
import { makeHistory, wholeText } from "../test-helpers";
import { APP_VERSION } from "../version";
import {
  answerQuestion,
  clickBackLink,
  openRoundOptions,
  clickButton,
  clickLink,
  noQuestionDialog,
  questionDialog,
  renderApp,
} from "../test-render";

const DAY_MILLISECONDS = 86_400_000;

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.fontSize;
  delete document.documentElement.dataset.motion;
  vi.restoreAllMocks();
});

const dayFromNow = (days: number) => localDateString(Date.now() + days * DAY_MILLISECONDS);
const examDateField = () => screen.getByLabelText("Exam date");

function renderSettings() {
  renderApp();
  clickLink("Settings");
}

function chooseFile(label: string, name: string, text: string) {
  const file = new File([text], name, { type: "application/json" });
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
}

describe("settings page", () => {
  it("opens from the Settings link in the top bar and leads back to the start page", () => {
    renderApp();
    clickLink("Settings");
    expect(screen.getByRole("heading", { level: 1, name: "Your settings" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#settings");
    clickBackLink("Home");
    expect(screen.getByRole("heading", { level: 1, name: "CCAR-F Study" })).toBeInTheDocument();
  });

  it("has the seven sections and keeps the tab bar", () => {
    renderSettings();
    for (const name of [
      "Rounds",
      "Exam",
      "Appearance",
      "Your data",
      "Catalogs",
      "Danger zone",
      "About",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });

  it("jumps to a section and focuses its heading from the strip under the title", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderSettings();
    const strip = within(screen.getByRole("navigation", { name: "Settings sections" }));
    expect(strip.getAllByRole("button")).toHaveLength(7);
    fireEvent.click(strip.getByRole("button", { name: "Danger zone" }));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { level: 2, name: "Danger zone" })).toHaveFocus();
  });

  it("marks the tab of the section in view and moves the mark on scroll", () => {
    // jsdom has no layout: place the headings by hand, Rounds above the line, the rest below
    const tops: Record<string, number> = { "settings-rounds": 10 };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return { top: tops[this.id] ?? 900 } as DOMRect;
    });
    renderSettings();
    const strip = within(screen.getByRole("navigation", { name: "Settings sections" }));
    expect(strip.getByRole("button", { name: "Rounds" })).toHaveAttribute("aria-current", "true");
    expect(strip.getByRole("button", { name: "Exam" })).not.toHaveAttribute("aria-current");
    tops["settings-rounds"] = -500;
    tops["settings-exam"] = 50;
    fireEvent.scroll(window);
    expect(strip.getByRole("button", { name: "Exam" })).toHaveAttribute("aria-current", "true");
    expect(strip.getByRole("button", { name: "Rounds" })).not.toHaveAttribute("aria-current");
  });

  it("puts About before the Danger zone, in the page and in the strip", () => {
    renderSettings();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings.indexOf("About")).toBeLessThan(headings.indexOf("Danger zone"));
    expect(headings[headings.length - 1]).toBe("Danger zone");
    const tabs = within(screen.getByRole("navigation", { name: "Settings sections" }))
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(tabs.slice(-2)).toEqual(["About", "Danger zone"]);
  });

  it("tags built-in catalogs and shows the online line only when offline", () => {
    renderSettings();
    expect(screen.getAllByText("Built in", { selector: ".tag-builtin" }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/You are offline/)).not.toBeInTheDocument();
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    cleanup();
    renderSettings();
    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
  });

  it("groups the cards under two headings", () => {
    renderSettings();
    expect(screen.getByRole("group", { name: "Study" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Data and app" })).toBeInTheDocument();
  });

  it("links to the Help page from the top of the page", () => {
    renderSettings();
    clickButton("Open Help");
    expect(window.location.hash).toBe("#help");
  });

  it("is reached from the start page link while no exam date is set", () => {
    renderApp();
    clickButton("Set exam date");
    expect(screen.getByRole("heading", { level: 1, name: "Your settings" })).toBeInTheDocument();
  });
});

describe("exam date", () => {
  it("shows the days on the start page and saves the date", () => {
    renderSettings();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(10) } });
    expect(loadSettings().examDate).toBe(dayFromNow(10));
    clickBackLink("Home");
    expect(screen.getByText(wholeText("10 days to your exam"))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Set exam date" })).not.toBeInTheDocument();
  });

  it("refuses a day in the past and keeps the saved date", () => {
    renderSettings();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(10) } });
    fireEvent.change(examDateField(), { target: { value: dayFromNow(-1) } });
    expect(screen.getByText("Pick today or a later day as your exam date.")).toBeInTheDocument();
    expect(loadSettings().examDate).toBe(dayFromNow(10));
  });

  it("removes the date again", () => {
    renderSettings();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(3) } });
    clickButton("Remove exam date");
    expect(loadSettings().examDate).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove exam date" })).not.toBeInTheDocument();
    clickBackLink("Home");
    expect(screen.queryByText(/to your exam/)).not.toBeInTheDocument();
  });
});

describe("backup", () => {
  it("exports a file and notes the time", () => {
    const createObjectURL = vi.fn(() => "blob:test");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderSettings();
    expect(screen.getByText("No backup yet")).toBeInTheDocument();
    clickButton("Export backup");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(loadBackupInfo().lastExportAt).not.toBeNull();
    expect(screen.queryByText("No backup yet")).not.toBeInTheDocument();
    expect(screen.getByText("Last backup: today")).toBeInTheDocument();
    expect(screen.getByText(/Saved as ccarf-backup-\d{4}-\d{2}-\d{2}\.json/)).toBeInTheDocument();
    expect(screen.getAllByText(DOWNLOAD_STARTED_MESSAGE).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { level: 1, name: "Your settings" })).toBeInTheDocument();
  });

  it("names a file that is not a backup and changes nothing", async () => {
    renderSettings();
    chooseFile("Backup file", "bad.json", "nope");
    expect(await screen.findByText('"bad.json" could not be restored')).toBeInTheDocument();
    expect(screen.getByText(/Nothing was imported/)).toBeInTheDocument();
  });

  it("does not restore when the learner declines", async () => {
    renderSettings();
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    await screen.findByRole("alertdialog");
    await answerQuestion(false);
    expect(screen.queryByText("Backup restored")).not.toBeInTheDocument();
  });

  it("restores a backup after the learner agrees", async () => {
    renderSettings();
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    await screen.findByRole("alertdialog");
    await answerQuestion(true);
    expect(await screen.findByText("Backup restored")).toBeInTheDocument();
    expect(screen.getAllByText(BACKUP_RESTORED_MESSAGE).length).toBeGreaterThan(0);
  });

  it("shows the restore result directly under the backup buttons, before the storage overview", async () => {
    renderSettings();
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    await screen.findByRole("alertdialog");
    await answerQuestion(true);
    const result = await screen.findByText("Backup restored");
    const buttons = screen.getByRole("button", { name: "Restore backup" });
    const storage = screen.getByText(/Storage used/);
    expect(buttons.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(result.compareDocumentPosition(storage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("gives no success toast when the backup cannot be read", async () => {
    renderSettings();
    chooseFile("Backup file", "bad.json", "nope");
    await screen.findByText('"bad.json" could not be restored');
    expect(screen.queryByText(BACKUP_RESTORED_MESSAGE)).not.toBeInTheDocument();
  });

  it("can export a backup from the danger zone and notes the time", () => {
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:test"), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderSettings();
    clickButton("Export backup first");
    expect(loadBackupInfo().lastExportAt).not.toBeNull();
    expect(screen.queryByText("No backup yet")).not.toBeInTheDocument();
    expect(screen.getByText("Last backup: today")).toBeInTheDocument();
  });
});

describe("settings texts", () => {
  it("shows the chosen exam date as text under an Exam date heading", () => {
    renderSettings();
    expect(screen.getByRole("heading", { level: 3, name: "Exam date" })).toBeInTheDocument();
    expect(screen.getByText(/Planning an exam day/)).toBeInTheDocument();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(30) } });
    expect(screen.getByText(/Your exam is on \d{1,2} \w{3} \d{4}\./)).toBeInTheDocument();
    expect(screen.queryByText(/Planning an exam day/)).not.toBeInTheDocument();
  });

  it("goes back to the plain hint when the exam date is removed", () => {
    renderSettings();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(30) } });
    clickButton("Remove exam date");
    expect(screen.getByText(/Planning an exam day/)).toBeInTheDocument();
  });

  it("opens the storage overview from a summary line", () => {
    renderSettings();
    const summary = screen.getByText(/Storage used: /);
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.closest("details")).not.toHaveAttribute("open");
  });
});

describe("catalog import", () => {
  function importTemplate() {
    renderSettings();
    chooseFile("Catalog file", "mine.json", catalogTemplateText());
  }

  it("adds the catalog to the list and to the start page", async () => {
    importTemplate();
    expect(await screen.findByText('Imported "My questions" (2 questions)')).toBeInTheDocument();
    expect(screen.getByText("Imported", { selector: ".tag-imported" })).toBeInTheDocument();
    expect(localStorage.getItem(KEY_IMPORTED)).toContain("my-catalog");
    clickBackLink("Home");
    expect(screen.getByRole("heading", { name: /My questions/ })).toBeInTheDocument();
  });

  it("names the problems of a broken file and imports nothing", async () => {
    renderSettings();
    chooseFile("Catalog file", "broken.json", JSON.stringify({ id: "x" }));
    expect(await screen.findByText('"broken.json" has problems')).toBeInTheDocument();
    expect(screen.getByText(/Nothing was imported/)).toBeInTheDocument();
    expect(localStorage.getItem(KEY_IMPORTED)).toBeNull();
  });

  it("names a file that is not JSON", async () => {
    renderSettings();
    chooseFile("Catalog file", "text.json", "hello");
    expect(await screen.findByText(/not valid JSON/)).toBeInTheDocument();
  });

  it("shows the result under the section that caused it", async () => {
    renderSettings();
    chooseFile("Backup file", "bad.json", "nope");
    const title = await screen.findByText('"bad.json" could not be restored');
    const dataHeading = screen.getByRole("heading", { name: "Your data" });
    const catalogsHeading = screen.getByRole("heading", { name: "Catalogs" });
    expect(dataHeading.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(catalogsHeading.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
  });

  it("asks before it replaces a catalog and keeps the old one when declined", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    chooseFile("Catalog file", "again.json", catalogTemplateText());
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("my-catalog");
    await answerQuestion(false);
    expect(screen.getAllByText("Imported", { selector: ".tag-imported" })).toHaveLength(1);
  });

  it("removes an imported catalog from the list after the learner agrees", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    clickButton("Remove My questions");
    await answerQuestion(true);
    expect(screen.queryByText("Imported", { selector: ".tag-imported" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Catalog removed.").length).toBeGreaterThan(0);
    expect(JSON.parse(localStorage.getItem(KEY_IMPORTED)!)).toEqual({});
  });

  it("keeps the catalog when the learner declines to remove it", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    clickButton("Remove My questions");
    await answerQuestion(false);
    expect(screen.getByText("Imported", { selector: ".tag-imported" })).toBeInTheDocument();
  });

  it("still removes an imported catalog from its card on the start page", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    clickBackLink("Home");
    clickButton("Remove");
    await answerQuestion(true);
    expect(screen.queryByRole("heading", { name: /My questions/ })).not.toBeInTheDocument();
    expect(screen.getByText("Catalog removed.")).toBeInTheDocument();
  });
});

describe("learning settings", () => {
  const switchNamed = (name: string) => screen.getByRole("switch", { name: new RegExp(name) });

  it("shares one stored value with the catalog page", () => {
    renderSettings();
    fireEvent.click(switchNamed("Check before answering"));
    expect(loadSettings().checkFirst).toBe(true);
    clickBackLink("Home");
    clickButton("Practice");
    openRoundOptions();
    expect(switchNamed("Check before answering")).toHaveAttribute("aria-checked", "true");
  });

  it("sets the default of repeating wrong questions for catalogs without an own choice", () => {
    renderSettings();
    fireEvent.click(switchNamed("Repeat wrong questions"));
    expect(loadSettings().repeatDefault).toBe(true);
    clickBackLink("Home");
    clickButton("Practice");
    openRoundOptions();
    expect(switchNamed("Repeat wrong questions")).toHaveAttribute("aria-checked", "true");
  });

  it("saves the round length, the share of new questions and the exam mode", () => {
    renderSettings();
    fireEvent.click(screen.getByRole("button", { name: "15" }));
    fireEvent.click(screen.getByRole("button", { name: "Many" }));
    fireEvent.click(screen.getByRole("button", { name: "No time limit" }));
    expect(loadSettings()).toMatchObject({
      length: 15,
      newQuestionShare: "many",
      examMode: "untimed",
    });
  });
});

describe("round length", () => {
  it("is one choice shared with the Practice page, and says so", () => {
    renderSettings();
    expect(screen.getByText(/same choice as on the Practice page/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "15" }));
    clickBackLink("Home");
    clickButton("Practice");
    const group = screen.getByRole("group", { name: "Questions per round" });
    expect(within(group).getByRole("button", { name: "15" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("appearance settings", () => {
  const chooseTheme = (name: string) =>
    fireEvent.click(within(screen.getByRole("group", { name: "Theme" })).getByText(name));

  it("saves Dark and applies it", () => {
    renderSettings();
    chooseTheme("Dark");
    expect(localStorage.getItem(KEY_THEME)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("removes the saved theme on Device and follows the device", () => {
    localStorage.setItem(KEY_THEME, "dark");
    renderSettings();
    chooseTheme("Device");
    expect(localStorage.getItem(KEY_THEME)).toBeNull();
    expect(
      within(screen.getByRole("group", { name: "Theme" })).getByText("Device"),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("follows a change of the device setting while Device is chosen, not after a saved choice", () => {
    let handler: () => void = () => undefined;
    const query = {
      matches: false,
      addEventListener: (_type: string, listener: () => void) => (handler = listener),
      removeEventListener: vi.fn(),
    };
    window.matchMedia = vi.fn().mockReturnValue(query) as unknown as typeof window.matchMedia;
    renderSettings();
    expect(document.documentElement.dataset.theme).toBe("light");
    query.matches = true;
    act(() => handler());
    expect(document.documentElement.dataset.theme).toBe("dark");
    chooseTheme("Light"); // a saved choice ends the listening
    expect(query.removeEventListener).toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("saves a choice again when the button in the top bar is used after Device", () => {
    renderSettings();
    chooseTheme("Device");
    fireEvent.click(screen.getByRole("button", { name: /Switch to dark mode/ }));
    expect(localStorage.getItem(KEY_THEME)).toBe("dark");
  });

  it("sets the text size and the motion setting on the page", () => {
    renderSettings();
    fireEvent.click(screen.getByRole("button", { name: "Large" }));
    expect(document.documentElement.dataset.fontSize).toBe("large");
    fireEvent.click(screen.getByRole("switch", { name: /Always reduce motion/ }));
    expect(document.documentElement.dataset.motion).toBe("reduce");
    expect(loadSettings()).toMatchObject({ fontSize: "large", reduceMotion: "on" });
    fireEvent.click(screen.getByRole("switch", { name: /Always reduce motion/ }));
    expect(document.documentElement.dataset.motion).toBe("device");
  });

  it("turns the letter and digit shortcuts off and on", () => {
    renderSettings();
    fireEvent.click(screen.getByRole("switch", { name: /Letter and digit shortcuts/ }));
    expect(loadSettings().shortcuts).toBe(false);
  });
});

const TEST_CATALOG_ID = "test";
const storeAnswers = (count: number) =>
  saveHistory(makeHistory(TEST_CATALOG_ID, "D1", Array<boolean>(count).fill(true)));

describe("storage overview and reported questions", () => {
  it("lists the storage areas and how many answers are kept", () => {
    storeAnswers(3);
    renderSettings();
    expect(screen.getByText(/Storage used: /)).toBeInTheDocument();
    expect(screen.getByText("Answer history")).toBeInTheDocument();
    expect(screen.getByText(/Answers kept: 3\./)).toBeInTheDocument();
  });

  it("shows no reported questions block when there are none", () => {
    renderSettings();
    expect(screen.queryByRole("heading", { name: "Reported questions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Export reported questions" })).toBeNull();
  });

  it("exports the reported questions and links to the statistics", () => {
    saveFlag(TEST_CATALOG_ID, "d1-0", "wrong answer");
    const createObjectURL = vi.fn(() => "blob:test");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderSettings();
    expect(screen.getByText(/1 reported question\./)).toBeInTheDocument();
    clickButton("Export reported questions");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText(DOWNLOAD_STARTED_MESSAGE).length).toBeGreaterThan(0);
    clickButton("Review in Stats");
    expect(window.location.hash).toBe("#stats");
  });
});

describe("danger zone", () => {
  it("resets one catalog after the learner agrees and stays on the page", async () => {
    storeAnswers(3);
    renderSettings();
    clickButton("Reset progress for Test catalog");
    await answerQuestion(true);
    expect(loadHistory()).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 1, name: "Your settings" })).toBeInTheDocument();
  });

  it("names the catalog on the confirm button of the reset", async () => {
    storeAnswers(3);
    renderSettings();
    clickButton("Reset progress for Test catalog");
    expect(
      await within(questionDialog()).findByRole("button", { name: "Reset Test catalog" }),
    ).toBeInTheDocument();
  });

  it("keeps the progress when the learner declines the reset", async () => {
    storeAnswers(3);
    renderSettings();
    clickButton("Reset progress for Test catalog");
    await answerQuestion(false);
    expect(loadHistory()).toHaveLength(3);
  });

  it("changes nothing when the first question of Delete all data is declined", async () => {
    storeAnswers(3);
    renderSettings();
    clickButton("Delete all data");
    await answerQuestion(false);
    expect(noQuestionDialog()).not.toBeInTheDocument();
    expect(loadHistory()).toHaveLength(3);
  });

  it("asks a second time without a backup and keeps the data when that is declined", async () => {
    storeAnswers(3);
    renderSettings();
    clickButton("Delete all data");
    await answerQuestion(true);
    expect(questionDialog()).toHaveTextContent("You have not exported a backup yet");
    await answerQuestion(false);
    expect(loadHistory()).toHaveLength(3);
  });

  it("deletes everything after both confirmations and returns to the start page", async () => {
    storeAnswers(3);
    saveSettings({ ...loadSettings(), length: 20 });
    renderSettings();
    clickButton("Delete all data");
    await answerQuestion(true);
    await answerQuestion(true);
    expect(loadHistory()).toHaveLength(0);
    expect(loadSettings().length).toBe(10);
    expect(screen.getByRole("heading", { level: 1, name: "CCAR-F Study" })).toBeInTheDocument();
    expect(screen.getAllByText("All data deleted.").length).toBeGreaterThan(0);
  });

  it("names the data on the confirm button of Delete all data", async () => {
    storeAnswers(3);
    renderSettings();
    clickButton("Delete all data");
    const buttons = within(questionDialog()).getAllByRole("button");
    expect(buttons[buttons.length - 1]).toHaveTextContent("Delete all data");
    await answerQuestion(false);
  });

  it("asks only once when a backup exists", async () => {
    saveBackupInfo({ lastExportAt: new Date().toISOString() });
    renderSettings();
    clickButton("Delete all data");
    await answerQuestion(true);
    expect(noQuestionDialog()).not.toBeInTheDocument();
    expect(screen.getAllByText("All data deleted.").length).toBeGreaterThan(0);
  });
});

describe("backup reminder", () => {
  const oldBackup = () => new Date(Date.now() - 40 * DAY_MILLISECONDS).toISOString();

  it("shows on the start page for an old backup and goes away after the export", () => {
    storeAnswers(25);
    saveBackupInfo({ lastExportAt: oldBackup() });
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:test"), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderApp();
    expect(screen.getByText(/Last backup 40 days ago/)).toBeInTheDocument();
    clickButton("Back up now");
    expect(screen.getByRole("heading", { level: 1, name: "Your settings" })).toBeInTheDocument();
    clickButton("Export backup");
    clickBackLink("Home");
    expect(screen.queryByText(/Last backup \d+ days ago/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back up now" })).not.toBeInTheDocument();
  });

  it("does not show with too few answers", () => {
    storeAnswers(5);
    renderApp();
    expect(screen.queryByRole("button", { name: "Back up now" })).not.toBeInTheDocument();
  });

  it("is switched off in Settings", () => {
    storeAnswers(25);
    renderSettings();
    fireEvent.click(screen.getByRole("switch", { name: /Remind me to back up/ }));
    expect(loadSettings().backupReminder).toBe(false);
    clickBackLink("Home");
    expect(screen.queryByRole("button", { name: "Back up now" })).not.toBeInTheDocument();
  });
});

describe("about", () => {
  it("shows the version and leads to the help page", () => {
    renderSettings();
    expect(
      screen.getByText(new RegExp(`version ${APP_VERSION.replaceAll(".", "\\.")}`)),
    ).toBeInTheDocument();
    clickButton("Read the Help page");
    expect(screen.getByRole("heading", { level: 1, name: "Help" })).toBeInTheDocument();
  });

  it("no longer shows the version line on the start page", () => {
    renderApp();
    expect(screen.queryByText(/CCAR-F Study · version/)).not.toBeInTheDocument();
  });

  it("says that updates are not checked without a service worker", async () => {
    renderSettings();
    clickButton("Check for update");
    expect(await screen.findByText(/only checked in the installed or published app/)).toBeVisible();
  });
});
