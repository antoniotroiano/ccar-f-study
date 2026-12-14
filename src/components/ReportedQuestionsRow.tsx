/* Settings, "Your data": export of the questions reported as possibly wrong */
import { useApp } from "../context";
import { downloadText } from "../lib/download";
import { listReported, reportedFileContent, reportedFileName } from "../reported";
import { loadFlags } from "../storage";

export function ReportedQuestionsRow() {
  const { state, navigate } = useApp();
  const list = listReported(loadFlags(), state.catalogs);

  if (list.length === 0) {
    return (
      <>
        <h3>Reported questions</h3>
        <p className="hint">
          None yet. After answering a question, use &quot;Report a problem with this question&quot;
          when something seems off.
        </p>
      </>
    );
  }
  return (
    <>
      <h3>Reported questions</h3>
      <p className="hint">
        {list.length} reported {list.length === 1 ? "question" : "questions"}. Share the list to
        have them checked against the sources.
      </p>
      <div className="button-row">
        <button
          className="button secondary"
          type="button"
          onClick={() => downloadText(reportedFileName(Date.now()), reportedFileContent(list))}
        >
          Export reported questions
        </button>
        <button className="link-button" type="button" onClick={() => navigate({ name: "stats" })}>
          Review in Statistics
        </button>
      </div>
    </>
  );
}
