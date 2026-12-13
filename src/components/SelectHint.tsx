/* "Select 2": shown for questions with more than one right option */
interface SelectHintProps {
  required: number;
  selectedCount: number | null; // null: do not show the count (the question is answered)
}

export function SelectHint({ required, selectedCount }: SelectHintProps) {
  if (required <= 1) return null;
  return (
    <p className="select-hint">
      <strong>Select {required}</strong>
      {selectedCount === null ? "" : ` · ${selectedCount} of ${required} selected`}
    </p>
  );
}
