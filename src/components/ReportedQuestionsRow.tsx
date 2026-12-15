/* Settings, "Your data": export of the questions reported as possibly wrong */
import { useApp } from "../context";
import { downloadText } from "../lib/download";
import { DOWNLOAD_STARTED_MESSAGE } from "../more-flow";
import { listReported, reportedFileContent, reportedFileName } from "../reported";
import { loadFlags } from "../storage";

export function ReportedQuestionsRow() {
  const { state, navigate, showToast } = useApp();
  const list = listReported(loadFlags(), state.catalogs);

  function exportReported() {
    downloadText(reportedFileName(Date.now()), reportedFileContent(list));
    showToast(DOWNLOAD_STARTED_MESSAGE);
  }

  // Nothing to export yet: the Help page explains how to report a question
  if (list.length === 0) return null;
  return (
    <>
      <h3>Reported questions</h3>
      <p className="hint">
        {list.length} reported {list.length === 1 ? "question" : "questions"}. Share the list to
        have them checked against the sources.
      </p>
      <div className="button-row">
        <button className="button secondary" type="button" onClick={exportReported}>
          Export reported questions
        </button>
        <button className="link-button" type="button" onClick={() => navigate({ name: "stats" })}>
          Review in Stats
        </button>
      </div>
    </>
  );
}
