import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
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
import { makeHistory, wholeText } from "../test-helpers";
import { APP_VERSION } from "../version";
import { clickBackLink, clickButton, renderApp } from "../test-render";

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
  clickButton("Settings");
}

function chooseFile(label: string, name: string, text: string) {
  const file = new File([text], name, { type: "application/json" });
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
}

describe("settings page", () => {
  it("opens from the gear in the top bar and leads back to the start page", () => {
    renderApp();
    clickButton("Settings");
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#settings");
    clickBackLink("Home");
    expect(screen.getByRole("heading", { level: 1, name: "CCAR-F Study" })).toBeInTheDocument();
  });

  it("has the six sections and keeps the tab bar", () => {
    renderSettings();
    for (const name of [
      "Learning",
      "Appearance and input",
      "Your data",
      "Catalogs",
      "Danger zone",
      "About",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole("navigation", { name: /./ })).toBeInTheDocument();
  });

  it("is reached from the start page link while no exam date is set", () => {
    renderApp();
    clickButton("Set exam date");
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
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
    clickButton("Remove");
    expect(loadSettings().examDate).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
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
    expect(screen.getByText("Last backup: never")).toBeInTheDocument();
    clickButton("Export progress");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(loadBackupInfo().lastExportAt).not.toBeNull();
    expect(screen.queryByText("Last backup: never")).not.toBeInTheDocument();
    expect(screen.getAllByText("Backup file created.").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
  });

  it("names a file that is not a backup and changes nothing", async () => {
    renderSettings();
    chooseFile("Backup file", "bad.json", "nope");
    expect(await screen.findByText('"bad.json" could not be restored')).toBeInTheDocument();
    expect(screen.getByText(/Nothing was imported/)).toBeInTheDocument();
  });

  it("does not restore when the learner declines", async () => {
    renderSettings();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(screen.queryByText("Backup restored")).not.toBeInTheDocument();
  });

  it("restores a backup after the learner agrees", async () => {
    renderSettings();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    expect(await screen.findByText("Backup restored")).toBeInTheDocument();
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
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile("Catalog file", "again.json", catalogTemplateText());
    await waitFor(() =>
      expect(confirm).toHaveBeenCalledWith(expect.stringContaining("my-catalog")),
    );
    expect(screen.getAllByText("Imported", { selector: ".tag-imported" })).toHaveLength(1);
  });

  it("removes an imported catalog from the list after the learner agrees", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Remove My questions");
    expect(screen.queryByText("Imported", { selector: ".tag-imported" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Catalog removed.").length).toBeGreaterThan(0);
    expect(JSON.parse(localStorage.getItem(KEY_IMPORTED)!)).toEqual({});
  });

  it("keeps the catalog when the learner declines to remove it", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Remove My questions");
    expect(screen.getByText("Imported", { selector: ".tag-imported" })).toBeInTheDocument();
  });

  it("still removes an imported catalog from its card on the start page", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    clickBackLink("Home");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Remove");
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
    expect(switchNamed("Check before answering")).toHaveAttribute("aria-checked", "true");
  });

  it("sets the default of repeating wrong questions for catalogs without an own choice", () => {
    renderSettings();
    fireEvent.click(switchNamed("Repeat wrong questions"));
    expect(loadSettings().repeatDefault).toBe(true);
    clickBackLink("Home");
    clickButton("Practice");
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
    fireEvent.click(screen.getByRole("switch", { name: /Reduce motion/ }));
    expect(document.documentElement.dataset.motion).toBe("reduce");
    expect(loadSettings()).toMatchObject({ fontSize: "large", reduceMotion: "on" });
    fireEvent.click(screen.getByRole("switch", { name: /Reduce motion/ }));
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
    expect(screen.getByRole("heading", { name: "Storage used" })).toBeInTheDocument();
    expect(screen.getByText("Answer history")).toBeInTheDocument();
    expect(screen.getByText(/Answers kept: 3 of 1000/)).toBeInTheDocument();
  });

  it("says when there are no reported questions", () => {
    renderSettings();
    expect(screen.getByText(/None yet\./)).toBeInTheDocument();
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
    clickButton("Review in Statistics");
    expect(window.location.hash).toBe("#stats");
  });
});

describe("danger zone", () => {
  it("resets one catalog after the learner agrees and stays on the page", () => {
    storeAnswers(3);
    renderSettings();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Reset progress for Test catalog");
    expect(loadHistory()).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
  });

  it("keeps the progress when the learner declines the reset", () => {
    storeAnswers(3);
    renderSettings();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Reset progress for Test catalog");
    expect(loadHistory()).toHaveLength(3);
  });

  it("changes nothing when the first question of Delete all data is declined", () => {
    storeAnswers(3);
    renderSettings();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Delete all data");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(loadHistory()).toHaveLength(3);
  });

  it("asks a second time without a backup and keeps the data when that is declined", () => {
    storeAnswers(3);
    renderSettings();
    const confirm = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);
    clickButton("Delete all data");
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(loadHistory()).toHaveLength(3);
  });

  it("deletes everything after both confirmations and returns to the start page", () => {
    storeAnswers(3);
    saveSettings({ ...loadSettings(), length: 20 });
    renderSettings();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Delete all data");
    expect(loadHistory()).toHaveLength(0);
    expect(loadSettings().length).toBe(10);
    expect(screen.getByRole("heading", { level: 1, name: "CCAR-F Study" })).toBeInTheDocument();
    expect(screen.getAllByText("All data deleted.").length).toBeGreaterThan(0);
  });

  it("asks only once when a backup exists", () => {
    saveBackupInfo({ lastExportAt: new Date().toISOString() });
    renderSettings();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Delete all data");
    expect(confirm).toHaveBeenCalledTimes(1);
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
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument();
    clickButton("Export progress");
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
