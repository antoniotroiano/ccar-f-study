/* Overview of the ways to practise: one tile per way, in two groups. It is the page behind the Practice tab of a phone
   and behind the word "Practice" in the top bar. Nothing is stored here. */
import { useApp } from "../context";
import { Icon } from "../components/Icon";
import { NavLink } from "../components/NavLink";
import { PRACTICE_GROUPS, practiceEntries, practiceEntryOfRoute, practiceEntryTag } from "../nav";
import { readPracticeTagContext } from "../practice-tags";

export function PracticeScreen() {
  const { state } = useApp();
  const entries = practiceEntries(state.catalogs);
  const tagContext = readPracticeTagContext(state.catalogs);
  const currentEntry = practiceEntryOfRoute(state.route);
  return (
    <section className="screen practice-screen">
      <h1 className="page-title">
        <strong>Practice</strong>
      </h1>
      <p className="hint">Pick a way to learn.</p>
      {PRACTICE_GROUPS.map((group) => (
        <section key={group} aria-labelledby={`practice-group-${group}`}>
          <h2 className="practice-group" id={`practice-group-${group}`}>
            {group}
          </h2>
          <ul className="practice-tiles">
            {entries
              .filter((entry) => entry.group === group)
              .map((entry) => {
                const tag = practiceEntryTag(entry.name, tagContext);
                return (
                  <li
                    key={entry.name}
                    className={entry.name === "diagnostic" ? "is-first" : undefined}
                  >
                    <NavLink
                      className="practice-tile"
                      route={entry.route}
                      isCurrent={entry.name === currentEntry}
                    >
                      <span className="practice-tile-icon">
                        <Icon name={entry.icon} />
                      </span>
                      <b>
                        {entry.label}
                        {tag ? <span className="practice-tag">{tag}</span> : null}
                      </b>
                      <small>{entry.hint}</small>
                      <Icon name="next" />
                    </NavLink>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </section>
  );
}
