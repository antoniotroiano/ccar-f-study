/* "A new version of the app is ready." with a Reload button. Safe areas: the CSS places the bar below the top bar,
   which already includes env(safe-area-inset-top). */
interface UpdateBarProps {
  isVisible: boolean;
  onReload: () => void;
}

export function UpdateBar({ isVisible, onReload }: UpdateBarProps) {
  return (
    <div className="update-bar" role="status" hidden={!isVisible}>
      <span>A new version of the app is ready.</span>
      <button className="update-reload" type="button" onClick={onReload}>
        Reload
      </button>
    </div>
  );
}
