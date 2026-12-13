import { describe, expect, it } from "vitest";
import { catalogPromptText, catalogTemplateText } from "./catalog-template";
import { validateCatalogJson } from "./catalog-import";

describe("catalog template", () => {
  it("passes the import check without errors", () => {
    const result = validateCatalogJson(JSON.parse(catalogTemplateText()));
    expect(result.errors).toEqual([]);
    expect(result.catalog?.questions).toHaveLength(2);
  });

  it("is part of the prompt, with the placeholders the reader has to fill in", () => {
    const prompt = catalogPromptText();
    expect(prompt).toContain(catalogTemplateText());
    expect(prompt).toContain("[LANGUAGE]");
    expect(prompt).toContain("[NUMBER]");
    expect(prompt).toContain("[PASTE YOUR MATERIAL HERE]");
  });
});
