/* Stats: the rate for questions with one right answer (Select 1) against two (Select 2). It shows whether the
   harder kind needs its own practice, and how large it is in the catalog. The share in the real exam is not known. */
import { CONFIG } from "../config";
import { percent } from "../quiz";
import { questionKindStats, type KindStats } from "../stats";
import { loadProgress } from "../storage";
import type { Catalog } from "../types";
import { StatsMeter } from "./StatsMeter";

const KIND_TEXT = {
  single: { name: "Select 1", detail: "one right answer" },
  multi: { name: "Select 2", detail: "two right answers" },
} as const;

function KindRow({ item }: { item: KindStats }) {
  const text = KIND_TEXT[item.kind];
  const { rate, total } = item.allTime;
  return (
    <li className="stats-kind">
      <span>
        <strong>{text.name}</strong> · {text.detail}
      </span>
      <strong className="stats-kind-rate">{rate === null ? "–" : `${rate} %`}</strong>
      <small>
        {item.questions} questions · {total} answers
      </small>
      {rate === null ? null : (
        <StatsMeter
          percent={rate}
          label={`${text.name}: ${rate} percent over ${total} answers, target ${CONFIG.READY_TARGET}`}
          mark={CONFIG.READY_TARGET}
        />
      )}
    </li>
  );
}

export function StatsKinds({ catalog }: { catalog: Catalog }) {
  const kinds = questionKindStats(catalog, loadProgress());
  const multi = kinds.find((item) => item.kind === "multi");
  if (kinds.length < 2 || !multi) return null;
  return (
    <div className="stats-kinds">
      <p className="hint">All answers so far, a guessed answer counts as wrong.</p>
      <ul className="stats-kind-list">
        {kinds.map((item) => (
          <KindRow key={item.kind} item={item} />
        ))}
      </ul>
      <p className="hint">
        Select 2 is {percent(multi.questions, catalog.questions.length)}&nbsp;% of the catalog (
        {multi.questions} of {catalog.questions.length}). The share in the real exam is not
        published.
      </p>
    </div>
  );
}
