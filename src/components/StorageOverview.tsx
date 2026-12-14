/* Settings, "Your data": how much of the browser storage the app uses. Only reads, never changes anything. */
import { CONFIG } from "../config";
import { storageSummary } from "../storage";

const CHARACTERS_PER_KILOBYTE = 1024;

const kilobytes = (characters: number) => `${(characters / CHARACTERS_PER_KILOBYTE).toFixed(1)} KB`;

export function StorageOverview() {
  const summary = storageSummary();
  if (!summary) return <p className="hint">Storage is not available in this browser.</p>;
  return (
    <>
      <h3>Storage used</h3>
      <ul className="storage-list">
        {summary.areas.map((area) => (
          <li key={area.label}>
            <span>{area.label}</span>
            <span>{kilobytes(area.characters)}</span>
          </li>
        ))}
        <li className="storage-total">
          <span>Total</span>
          <span>{kilobytes(summary.totalCharacters)}</span>
        </li>
      </ul>
      <p className="hint">
        Answers kept: {summary.answers} of {CONFIG.HISTORY_LIMIT}. Rounds kept: {summary.rounds} of{" "}
        {CONFIG.ROUNDS_LIMIT}. The oldest ones are dropped when the limit is reached.
      </p>
    </>
  );
}
