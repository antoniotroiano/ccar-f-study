/* Every flashcard must name a file that exists in the local docs cache. docs/ is local only (ignored by git),
   so without it the check is skipped, also on CI. Run it with `npm run check-catalog`. */
import { describe, expect, it } from "vitest";
import { FLASHCARDS } from "../src/data/flashcards";

const DOCS_CACHE_FILES = import.meta.glob("../docs/official/docs-cache/*", {
  query: "?url",
  import: "default",
  eager: true,
});
const CACHE_NAMES = new Set(Object.keys(DOCS_CACHE_FILES).map((path) => path.split("/").pop()));

describe.skipIf(CACHE_NAMES.size === 0)("flashcard sources", () => {
  it("point to files of the docs cache", () => {
    for (const card of FLASHCARDS) expect(CACHE_NAMES, card.id).toContain(card.source);
  });
});
