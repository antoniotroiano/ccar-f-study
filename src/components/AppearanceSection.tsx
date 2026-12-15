/* Settings, "Appearance": theme, text size, motion, keyboard shortcuts */
import { FONT_SIZES, type FontSize } from "../config";
import { useApp } from "../context";
import type { Theme } from "../types";
import { Choice, SwitchRow } from "./parts";

type ThemeChoice = Theme | "device";

const THEME_CHOICES: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "device", label: "Device" },
];

const FONT_SIZE_LABELS: Record<FontSize, string> = { normal: "Normal", large: "Large" };

export function AppearanceSection() {
  const { state, chooseTheme, updateSettings } = useApp();
  const { settings } = state;
  const currentTheme: ThemeChoice = state.themeSource === "device" ? "device" : state.theme;

  return (
    <>
      <h3>Theme</h3>
      <div className="choice-group even" role="group" aria-label="Theme">
        {THEME_CHOICES.map(({ value, label }) => (
          <Choice
            key={value}
            label={label}
            isSelected={currentTheme === value}
            onSelect={() => chooseTheme(value)}
          />
        ))}
      </div>
      <p className="hint">Device follows the light or dark setting of your phone or computer.</p>

      <h3>Text size</h3>
      <div className="choice-group even" role="group" aria-label="Text size">
        {FONT_SIZES.map((size) => (
          <Choice
            key={size}
            label={FONT_SIZE_LABELS[size]}
            isSelected={settings.fontSize === size}
            onSelect={() => updateSettings({ fontSize: size })}
          />
        ))}
      </div>

      <SwitchRow
        id="settings-motion-label"
        label="Always reduce motion"
        isOn={settings.reduceMotion === "on"}
        onToggle={() =>
          updateSettings({ reduceMotion: settings.reduceMotion === "on" ? "device" : "on" })
        }
      >
        Turns off animations and transitions. Off means the app follows your device setting.
      </SwitchRow>
      <SwitchRow
        id="settings-shortcuts-label"
        className="switch-row-keyboard"
        label="Letter and digit shortcuts"
        isOn={settings.shortcuts}
        onToggle={() => updateSettings({ shortcuts: !settings.shortcuts })}
      >
        Choose answers with A to F and rate with 1 to 3. Only useful with a keyboard.
      </SwitchRow>
    </>
  );
}
