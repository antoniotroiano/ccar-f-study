/* Settings, "Catalogs": import of own catalogs and the list of all catalogs.
   Safe areas: the page sits inside the padded .screen. */
import { useRef, type ChangeEvent } from "react";
import { catalogPromptText, catalogTemplateText } from "../catalog-template";
import { useApp } from "../context";
import { useCatalogActions } from "../hooks/use-catalog-actions";
import {
  catalogFileTooLarge,
  checkCatalogText,
  importCatalog,
  replaceCatalogQuestion,
  unreadableFileReport,
  type ImportReport,
} from "../more-flow";
import { copyText } from "../lib/clipboard";
import { downloadText } from "../lib/download";
import type { Catalog } from "../types";

interface CatalogsSectionProps {
  onReport: (report: ImportReport | null) => void;
}

export function CatalogsSection({ onReport }: CatalogsSectionProps) {
  const { state, dispatch, showToast, confirm } = useApp();
  const { removeCatalog } = useCatalogActions();
  const catalogInput = useRef<HTMLInputElement>(null);

  // Reads the chosen file; the same file can be chosen again afterwards
  async function readCatalogFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const tooLarge = catalogFileTooLarge(file.name, file.size);
    if (tooLarge) {
      onReport(tooLarge);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      onReport(unreadableFileReport(file.name));
      return;
    }
    await importCatalogText(file.name, text);
  }

  async function importCatalogText(fileName: string, text: string) {
    const check = checkCatalogText(fileName, text, state.catalogs);
    if ("report" in check) {
      onReport(check.report);
      return;
    }
    if (check.isReplacing) {
      const isConfirmed = await confirm(replaceCatalogQuestion(check.catalog.id), {
        confirmLabel: "Replace",
      });
      if (!isConfirmed) return;
    }
    const result = importCatalog(fileName, check, state.catalogs);
    dispatch({ type: "setCatalogs", catalogs: result.catalogs });
    onReport(result.report);
  }

  async function copyPrompt() {
    const isCopied = await copyText(catalogPromptText());
    showToast(
      isCopied
        ? "Prompt copied."
        : "Copying is blocked here. Open the Help page and copy the prompt from the box.",
    );
  }

  async function remove(catalog: Catalog) {
    if (!(await removeCatalog(catalog))) return;
    onReport(null);
    showToast("Catalog removed.");
  }

  return (
    <>
      <p className="hint">
        Have your own questions? Import a catalog from a JSON file. Not sure how the file looks?
        Download the template, or copy the prompt and give it to an AI together with your material.
        An AI can make mistakes, so read the questions before you use them.
      </p>
      <div className="button-row">
        <button
          className="button secondary"
          type="button"
          onClick={() => catalogInput.current?.click()}
        >
          Import catalog
        </button>
        <button
          className="button secondary"
          type="button"
          onClick={() => downloadText("catalog-template.json", catalogTemplateText())}
        >
          Download template (JSON)
        </button>
        <button className="button secondary" type="button" onClick={() => void copyPrompt()}>
          Copy prompt for an AI
        </button>
      </div>
      <input
        ref={catalogInput}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label="Catalog file"
        onChange={(event) => void readCatalogFile(event)}
      />
      <ul className="settings-catalogs">
        {state.catalogs
          .filter((catalog) => !catalog.progressId)
          .map((catalog) => (
            <li className="settings-catalog" key={catalog.id}>
              <span>
                {catalog.title}{" "}
                {catalog.imported ? (
                  <span className="tag-imported">Imported</span>
                ) : (
                  <span className="tag-imported tag-builtin">Built in</span>
                )}
                <span className="hint"> · {catalog.questions.length} questions</span>
              </span>
              {catalog.imported ? (
                <button
                  className="link-button"
                  type="button"
                  aria-label={`Remove ${catalog.title}`}
                  onClick={() => remove(catalog)}
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))}
      </ul>
    </>
  );
}
