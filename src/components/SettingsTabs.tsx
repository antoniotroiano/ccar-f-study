/* Settings: a strip of jump links under the title, because the page is several screens long on a phone.
   Safe areas: the strip sits inside the padded .screen and scrolls sideways when it does not fit. */
export type SettingsSectionId =
  | "settings-rounds"
  | "settings-exam"
  | "settings-appearance"
  | "settings-data"
  | "settings-catalogs"
  | "settings-danger"
  | "settings-about";

export const SETTINGS_SECTIONS: { id: SettingsSectionId; label: string }[] = [
  { id: "settings-rounds", label: "Rounds" },
  { id: "settings-exam", label: "Exam" },
  { id: "settings-appearance", label: "Appearance" },
  { id: "settings-data", label: "Data" },
  { id: "settings-catalogs", label: "Catalogs" },
  { id: "settings-danger", label: "Danger zone" },
  { id: "settings-about", label: "About" },
];

export function jumpToSection(id: SettingsSectionId) {
  const heading = document.getElementById(id);
  if (!heading) return;
  heading.scrollIntoView?.({ block: "start" });
  // Move focus too, so a keyboard or screen reader user lands in the section
  heading.focus({ preventScroll: true });
}

export function SettingsTabs() {
  return (
    <nav className="settings-tabs" aria-label="Settings sections">
      {SETTINGS_SECTIONS.map((section) => (
        <button
          className="settings-tab"
          type="button"
          key={section.id}
          onClick={() => jumpToSection(section.id)}
        >
          {section.label}
        </button>
      ))}
    </nav>
  );
}
