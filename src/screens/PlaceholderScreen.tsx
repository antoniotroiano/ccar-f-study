/* Screens that the migration builds in a later step (search and help: step 22) */
import { useApp } from "../context";

export function PlaceholderScreen({ title }: { title: string }) {
  const { navigate } = useApp();
  return (
    <section className="screen">
      <h1 className="page-title">{title}</h1>
      <p className="hint">This page is not part of the new version yet.</p>
      <div className="button-row">
        <button className="button" type="button" onClick={() => navigate({ name: "home" })}>
          Back to the start page
        </button>
      </div>
    </section>
  );
}
