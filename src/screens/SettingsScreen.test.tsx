import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBackup } from "../backup";
import { catalogTemplateText } from "../catalog-template";
import { localDateString } from "../lib/dates";
import { KEY_IMPORTED, loadBackupInfo, loadSettings } from "../storage";
import { clickBackLink, clickButton, renderApp } from "../test-render";

const DAY_MILLISECONDS = 86_400_000;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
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
    expect(screen.getByText("10 days to your exam")).toBeInTheDocument();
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
