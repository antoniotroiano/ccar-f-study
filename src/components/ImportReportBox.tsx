/* What an import or restore tells the learner: a title, the problems (nothing was changed) and details */
import { useEffect, useRef } from "react";
import type { ImportReport } from "../more-flow";

const MAX_ERRORS_SHOWN = 12;
const MAX_WARNINGS_SHOWN = 6;

function list(items: string[], limit: number) {
  return (
    <ul>
      {items.slice(0, limit).map((item) => (
        <li key={item}>{item}</li>
      ))}
      {items.length > limit ? <li>…and {items.length - limit} more.</li> : null}
    </ul>
  );
}

export function ImportReportBox({ report }: { report: ImportReport }) {
  const hasErrors = report.errors.length > 0;
  const box = useRef<HTMLDivElement>(null);
  // The result must not hide below the fold on a phone: show it and move focus to it
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: "center" });
    box.current?.focus({ preventScroll: true });
  }, [report]);
  return (
    <div
      ref={box}
      tabIndex={-1}
      className={`import-report ${hasErrors ? "failed" : "done"}`}
      role="status"
    >
      <strong>{report.title}</strong>
      {hasErrors ? (
        <>
          <p>Nothing was imported. Fix these problems and try again:</p>
          {list(report.errors, MAX_ERRORS_SHOWN)}
        </>
      ) : null}
      {report.warnings.length > 0 ? (
        <>
          <p>Details:</p>
          {list(report.warnings, MAX_WARNINGS_SHOWN)}
        </>
      ) : null}
    </div>
  );
}
