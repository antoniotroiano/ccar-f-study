import { useApp } from "../context";

// Shown only with a mouse or keyboard (hidden on touch screens by CSS)
export function KeyboardHint({ isRating }: { isRating: boolean }) {
  const { state, updateSettings } = useApp();
  const isOn = state.settings.shortcuts;
  const keys = isOn ? `${isRating ? "1 Guessed · 2 Unsure · 3 Sure" : "letters choose"} · ` : "";
  return (
    <p className="kbd-hint">
      Keyboard: {keys}
      {isRating ? "" : "Enter continue · "}← → navigate
      <button
        className="link-button kbd-toggle"
        type="button"
        onClick={() => updateSettings({ shortcuts: !isOn })}
      >
        {isOn ? "Turn letter and digit shortcuts off" : "Turn letter and digit shortcuts on"}
      </button>
    </p>
  );
}
