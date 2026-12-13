/* "Read the note for 1.2": leads from a question to the study note of its task statement */
import { useApp } from "../context";
import { LEARN } from "../data/learn";
import { noteDomainOf } from "../search";

export function NoteLink({ taskId }: { taskId: string | null }) {
  const { navigate } = useApp();
  if (!taskId || !noteDomainOf(taskId, LEARN)) return null;
  return (
    <p>
      <button
        className="button ghost note-link"
        type="button"
        onClick={() => navigate({ name: "learn", taskId })}
      >
        Read the note for {taskId}
      </button>
    </p>
  );
}
