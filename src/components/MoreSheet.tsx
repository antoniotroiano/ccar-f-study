/* The sheet behind the "More" tab. Safe areas: the CSS pads .sheet with env(safe-area-inset-bottom) and the sides.
   Escape, a tap on the backdrop and a chosen place close it. Tab stays inside the sheet. */
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useApp } from "../context";
import { MORE_ITEMS } from "../nav";
import { navOfRoute, type Route } from "../router";
import { Icon } from "./Icon";
import { NavLink } from "./NavLink";

const FOCUSABLE = "a[href], button:not([disabled])";

interface MoreSheetProps {
  onClose: () => void;
  onChoose: (route: Route) => void;
}

export function MoreSheet({ onClose, onChoose }: MoreSheetProps) {
  const { state, toggleTheme } = useApp();
  const sheet = useRef<HTMLDivElement>(null);
  const currentNav = navOfRoute(state.route);
  const isDark = state.theme === "dark";

  useEffect(() => {
    sheet.current?.querySelector<HTMLElement>("a[href]")?.focus();
  }, []);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !sheet.current) return;
    const items = Array.from(sheet.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheet}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="More"
        onKeyDown={handleKeyDown}
      >
        <div className="sheet-head">
          <span>More</span>
          <button className="sheet-close" type="button" aria-label="Close" onClick={onClose}>
            <Icon name="cross" />
          </button>
        </div>
        {MORE_ITEMS.map((item) => (
          <NavLink
            key={item.name}
            className="sheet-item"
            route={item.route}
            isCurrent={item.name === currentNav}
            onNavigate={() => onChoose(item.route)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
        {/* A switch with a fixed name: the state is read as "on" or "off", not guessed from a changing label */}
        <button
          className="sheet-item"
          type="button"
          role="switch"
          aria-checked={isDark}
          onClick={toggleTheme}
        >
          <Icon name="moon" />
          <span>Dark mode</span>
          <span className="sheet-state" aria-hidden="true">
            {isDark ? "On" : "Off"}
          </span>
        </button>
      </div>
    </>
  );
}
