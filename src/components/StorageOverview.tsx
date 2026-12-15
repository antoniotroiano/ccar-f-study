/* Settings, "Your data": how much of the browser storage the app uses. Only reads, never changes anything. */
import { formatStorageSize } from "../lib/format";
import { storageSummary } from "../storage";

export function StorageOverview() {
  const summary = storageSummary();
  if (!summary) return <p className="hint">Storage is not available in this browser.</p>;
  return (
    <details className="storage-details">
      <summary>Storage used: {formatStorageSize(summary.totalCharacters)}</summary>
      <ul className="storage-list">
        {summary.areas.map((area) => (
          <li key={area.label}>
            <span>{area.label}</span>
            <span>{formatStorageSize(area.characters)}</span>
          </li>
        ))}
        <li className="storage-total">
          <span>Total</span>
          <span>{formatStorageSize(summary.totalCharacters)}</span>
        </li>
      </ul>
      <p className="hint">
        Answers kept: {summary.answers}. Rounds kept: {summary.rounds}.
      </p>
    </details>
  );
}
