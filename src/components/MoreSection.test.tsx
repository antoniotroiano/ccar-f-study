import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBackup } from "../backup";
import { catalogTemplateText } from "../catalog-template";
import { localDateString } from "../lib/dates";
import { KEY_IMPORTED, loadBackupInfo, loadSettings } from "../storage";
import { clickButton, renderApp } from "../test-render";

const DAY_MILLISECONDS = 86_400_000;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

const dayFromNow = (days: number) => localDateString(Date.now() + days * DAY_MILLISECONDS);
const examDateField = () => screen.getByLabelText("Exam date");

function chooseFile(label: string, name: string, text: string) {
  const file = new File([text], name, { type: "application/json" });
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });
}

function importTemplate() {
  renderApp();
  chooseFile("Catalog file", "mine.json", catalogTemplateText());
}

describe("exam date", () => {
  it("shows the days on the start page and saves the date", () => {
    renderApp();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(10) } });
    expect(screen.getByText("10 days to your exam")).toBeInTheDocument();
    expect(loadSettings().examDate).toBe(dayFromNow(10));
  });

  it("refuses a day in the past and keeps the saved date", () => {
    renderApp();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(10) } });
    fireEvent.change(examDateField(), { target: { value: dayFromNow(-1) } });
    expect(screen.getByText("Pick today or a later day as your exam date.")).toBeInTheDocument();
    expect(loadSettings().examDate).toBe(dayFromNow(10));
    expect(screen.getByText("10 days to your exam")).toBeInTheDocument();
  });

  it("removes the date again", () => {
    renderApp();
    fireEvent.change(examDateField(), { target: { value: dayFromNow(3) } });
    clickButton("Remove");
    expect(screen.queryByText(/to your exam/)).not.toBeInTheDocument();
    expect(loadSettings().examDate).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });
});

describe("backup", () => {
  it("exports a file and notes the time", () => {
    const createObjectURL = vi.fn(() => "blob:test");
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    renderApp();
    expect(screen.getByText("Last backup: never")).toBeInTheDocument();
    clickButton("Export progress");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(loadBackupInfo().lastExportAt).not.toBeNull();
    expect(screen.queryByText("Last backup: never")).not.toBeInTheDocument();
    expect(screen.getByText(/Check that it appeared in your downloads/)).toBeInTheDocument();
  });

  it("names a file that is not a backup and changes nothing", async () => {
    renderApp();
    chooseFile("Backup file", "bad.json", "nope");
    expect(await screen.findByText('"bad.json" could not be restored')).toBeInTheDocument();
    expect(screen.getByText(/Nothing was imported/)).toBeInTheDocument();
  });

  it("does not restore when the learner declines", async () => {
    renderApp();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(screen.queryByText("Backup restored")).not.toBeInTheDocument();
  });

  it("restores a backup after the learner agrees", async () => {
    renderApp();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    chooseFile("Backup file", "ok.json", JSON.stringify(buildBackup(Date.now(), "0.3.0")));
    expect(await screen.findByText("Backup restored")).toBeInTheDocument();
  });
});

describe("catalog import", () => {
  it("adds the catalog to the start page", async () => {
    importTemplate();
    expect(await screen.findByText('Imported "My questions" (2 questions)')).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /My questions/ })).toBeInTheDocument();
    expect(screen.getByText("Imported", { selector: ".tag-imported" })).toBeInTheDocument();
    expect(localStorage.getItem(KEY_IMPORTED)).toContain("my-catalog");
  });

  it("names the problems of a broken file and imports nothing", async () => {
    renderApp();
    chooseFile("Catalog file", "broken.json", JSON.stringify({ id: "x" }));
    expect(await screen.findByText('"broken.json" has problems')).toBeInTheDocument();
    expect(screen.getByText(/Nothing was imported/)).toBeInTheDocument();
    expect(localStorage.getItem(KEY_IMPORTED)).toBeNull();
  });

  it("names a file that is not JSON", async () => {
    renderApp();
    chooseFile("Catalog file", "text.json", "hello");
    expect(await screen.findByText(/not valid JSON/)).toBeInTheDocument();
  });

  it("asks before it replaces a catalog and keeps the old one when declined", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    chooseFile("Catalog file", "again.json", catalogTemplateText());
    await waitFor(() =>
      expect(confirm).toHaveBeenCalledWith(expect.stringContaining("my-catalog")),
    );
    expect(screen.getAllByRole("heading", { name: /My questions/ })).toHaveLength(1);
  });

  it("removes an imported catalog after the learner agrees", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    clickButton("Remove");
    expect(screen.queryByRole("heading", { name: /My questions/ })).not.toBeInTheDocument();
    expect(screen.getByText("Catalog removed.")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY_IMPORTED)!)).toEqual({});
  });

  it("keeps the catalog when the learner declines to remove it", async () => {
    importTemplate();
    await screen.findByText(/Imported "My questions"/);
    vi.spyOn(window, "confirm").mockReturnValue(false);
    clickButton("Remove");
    expect(screen.getByRole("heading", { name: /My questions/ })).toBeInTheDocument();
  });
});
