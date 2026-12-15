/* Settings: a strip of jump links under the title, because the page is several screens long on a phone.
   The tab of the section in view is marked, and a soft edge shows that more tabs wait to the right.
   Safe areas: the strip sits inside the padded .screen and scrolls sideways when it does not fit. */
import { useEffect, useRef, useState } from "react";

export type SettingsSectionId =
  | "settings-rounds"
  | "settings-exam"
  | "settings-appearance"
  | "settings-data"
  | "settings-catalogs"
  | "settings-about"
  | "settings-danger";

export const SETTINGS_SECTIONS: { id: SettingsSectionId; label: string }[] = [
  { id: "settings-rounds", label: "Rounds" },
  { id: "settings-exam", label: "Exam" },
  { id: "settings-appearance", label: "Appearance" },
  { id: "settings-data", label: "Data" },
  { id: "settings-catalogs", label: "Catalogs" },
  { id: "settings-about", label: "About" },
  { id: "settings-danger", label: "Danger zone" },
];

export function jumpToSection(id: SettingsSectionId) {
  const heading = document.getElementById(id);
  if (!heading) return;
  heading.scrollIntoView?.({ block: "start" });
  // Move focus too, so a keyboard or screen reader user lands in the section
  heading.focus({ preventScroll: true });
}

// A heading counts as reached when its top is above this line (below the fixed top bar)
const READING_LINE = 120;

// The last section whose heading has reached the reading line; the first one before any has
export function activeSectionId(tops: { id: SettingsSectionId; top: number }[]): SettingsSectionId {
  let active = tops[0]?.id ?? SETTINGS_SECTIONS[0]!.id;
  for (const { id, top } of tops) {
    if (top <= READING_LINE) active = id;
  }
  return active;
}

// True while part of the strip is hidden on the right
export function hasMoreToRight(scrollLeft: number, clientWidth: number, scrollWidth: number) {
  return scrollLeft + clientWidth < scrollWidth - 1;
}

function headingTops() {
  return SETTINGS_SECTIONS.flatMap(({ id }) => {
    const heading = document.getElementById(id);
    return heading ? [{ id, top: heading.getBoundingClientRect().top }] : [];
  });
}

export function SettingsTabs() {
  const strip = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<SettingsSectionId>(SETTINGS_SECTIONS[0]!.id);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    function onScroll() {
      // At the very bottom the last heading may never reach the reading line
      const isAtBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const last = SETTINGS_SECTIONS[SETTINGS_SECTIONS.length - 1]!.id;
      setActiveId(isAtBottom && window.scrollY > 0 ? last : activeSectionId(headingTops()));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    function onStripScroll() {
      if (!element) return;
      setHasMore(hasMoreToRight(element.scrollLeft, element.clientWidth, element.scrollWidth));
    }
    onStripScroll();
    element.addEventListener("scroll", onStripScroll, { passive: true });
    window.addEventListener("resize", onStripScroll);
    return () => {
      element.removeEventListener("scroll", onStripScroll);
      window.removeEventListener("resize", onStripScroll);
    };
  }, []);

  // Bring the active tab into view inside the strip. Only the strip scrolls: scrollIntoView
  // would move the whole page when the strip is off screen.
  useEffect(() => {
    const element = strip.current;
    const tab = element?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!element || !tab) return;
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < element.scrollLeft) element.scrollLeft = left;
    else if (right > element.scrollLeft + element.clientWidth) {
      element.scrollLeft = right - element.clientWidth;
    }
  }, [activeId]);

  return (
    <nav
      ref={strip}
      className={hasMore ? "settings-tabs has-more" : "settings-tabs"}
      aria-label="Settings sections"
    >
      {SETTINGS_SECTIONS.map((section) => (
        <button
          className="settings-tab"
          type="button"
          key={section.id}
          aria-current={section.id === activeId ? "true" : undefined}
          onClick={() => jumpToSection(section.id)}
        >
          {section.label}
        </button>
      ))}
    </nav>
  );
}
