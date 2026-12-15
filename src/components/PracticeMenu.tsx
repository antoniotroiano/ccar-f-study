/* "Practice" in the top bar: the word leads to the overview page, the small arrow opens a menu with the ways to
   practise. It is a disclosure (a button with aria-expanded and a list of real links), not role="menu".
   Keys: Enter, Space or the down arrow on the button open it and focus the first link; the arrows, Home and End move
   between the links; Escape closes it and gives the focus back to the button. A click outside, a chosen link and Tab
   out of the menu close it too. */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useApp } from "../context";
import {
  PRACTICE_GROUPS,
  PRACTICE_ROUTE,
  practiceEntries,
  practiceEntryOfRoute,
  practiceEntryTag,
} from "../nav";
import { readPracticeTagContext } from "../practice-tags";
import { routeToHash } from "../router";
import { Icon } from "./Icon";
import { NavLink } from "./NavLink";

const LINKS = "a[href]";

export function PracticeMenu({ isCurrent }: { isCurrent: boolean }) {
  const { state } = useApp();
  // The menu belongs to the screen it was opened on: Back, Forward or a link elsewhere closes it
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const hash = routeToHash(state.route);
  const isOpen = openedOn === hash;
  const entries = practiceEntries(state.catalogs);
  const currentEntry = practiceEntryOfRoute(state.route);
  const tagContext = isOpen ? readPracticeTagContext(state.catalogs) : null;

  const links = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(LINKS) ?? []);

  function open() {
    setOpenedOn(hash);
  }

  function close(isFocusBack: boolean) {
    setOpenedOn(null);
    if (isFocusBack) button.current?.focus();
  }

  // The first link gets the focus when the menu was opened with a key; a click on the arrow keeps it on the arrow
  const opensWithKey = useRef(false);
  useEffect(() => {
    if (isOpen && opensWithKey.current) links()[0]?.focus();
    opensWithKey.current = false;
  }, [isOpen]);

  // A click or tap outside closes it
  useEffect(() => {
    if (!isOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpenedOn(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen]);

  function onButtonKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      opensWithKey.current = true;
      if (isOpen) links()[0]?.focus();
      else open();
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      close(false);
    }
  }

  function onPanelKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    const items = links();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const target =
      event.key === "ArrowDown"
        ? items[Math.min(index + 1, items.length - 1)]
        : event.key === "ArrowUp"
          ? items[Math.max(index - 1, 0)]
          : event.key === "Home"
            ? items[0]
            : event.key === "End"
              ? items[items.length - 1]
              : undefined;
    if (!target) return;
    event.preventDefault();
    target.focus();
  }

  // Tab out of the menu (forward or back) closes it without taking the focus away from where Tab leads
  function onBlur(event: React.FocusEvent) {
    const next = event.relatedTarget;
    if (isOpen && next instanceof Node && !root.current?.contains(next)) setOpenedOn(null);
  }

  return (
    <span className="practice-menu" ref={root} onBlur={onBlur}>
      <NavLink
        className="site-link"
        route={PRACTICE_ROUTE}
        isCurrent={isCurrent}
        onNavigate={() => close(false)}
      >
        Practice
      </NavLink>
      <button
        ref={button}
        className={`practice-toggle${isCurrent ? " is-current" : ""}`}
        type="button"
        aria-label="Practice menu"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => (isOpen ? close(false) : open())}
        onKeyDown={onButtonKeyDown}
      >
        <Icon name="down" />
      </button>
      <div
        id={panelId}
        className="practice-panel"
        ref={panel}
        hidden={!isOpen}
        onKeyDown={onPanelKeyDown}
      >
        <nav aria-label="Practice">
          {PRACTICE_GROUPS.map((group) => (
            <section key={group}>
              <h2 className="practice-group">{group}</h2>
              <ul>
                {entries
                  .filter((entry) => entry.group === group)
                  .map((entry) => {
                    const tag = tagContext ? practiceEntryTag(entry.name, tagContext) : null;
                    return (
                      <li key={entry.name}>
                        <NavLink
                          className="practice-entry"
                          route={entry.route}
                          isCurrent={entry.name === currentEntry}
                          onNavigate={() => close(false)}
                        >
                          <Icon name={entry.icon} />
                          <b>{entry.label}</b>
                          {tag ? <span className="practice-tag">{tag}</span> : null}
                          {entry.inMenu ? <small>{entry.hint}</small> : null}
                        </NavLink>
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
        </nav>
      </div>
    </span>
  );
}
