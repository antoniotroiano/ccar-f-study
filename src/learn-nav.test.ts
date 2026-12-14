import { describe, expect, it } from "vitest";
import { neighboursOf } from "./learn-nav";
import type { DomainNotes, StudyTopic } from "./types";

function topic(id: string): StudyTopic {
  return { id, title: `Topic ${id}`, points: [], traps: [], docs: [] } as unknown as StudyTopic;
}
function notes(...ids: string[]): DomainNotes {
  return { checked: "2026-01-01", topics: ids.map(topic), guides: [], practice: [] };
}
const NOTES = {
  D1: notes("1.1", "1.2"),
  D2: notes("2.1"),
  D3: notes(),
  D4: notes("4.1"),
  D5: notes("5.1"),
};

describe("neighboursOf", () => {
  it("has no previous topic for the first one", () => {
    expect(neighboursOf("1.1", NOTES)).toMatchObject({ previous: null, next: { id: "1.2" } });
  });

  it("has no next topic for the last one", () => {
    expect(neighboursOf("5.1", NOTES)).toMatchObject({ previous: { id: "4.1" }, next: null });
  });

  it("crosses a domain border", () => {
    expect(neighboursOf("1.2", NOTES).next?.id).toBe("2.1");
    expect(neighboursOf("2.1", NOTES).previous?.id).toBe("1.2");
  });

  it("skips a domain without topics", () => {
    expect(neighboursOf("2.1", NOTES).next?.id).toBe("4.1");
  });

  it("returns nothing for an unknown id", () => {
    expect(neighboursOf("9.9", NOTES)).toEqual({ previous: null, next: null });
  });
});
