/* Settings, "About": version, connection, update check. Safe areas: the page sits inside the padded .screen. */
import { useState } from "react";
import { useApp } from "../context";
import { checkForUpdate, type UpdateCheck } from "../lib/service-worker";
import { APP_VERSION } from "../version";

const UPDATE_TEXT: Record<UpdateCheck, string> = {
  unsupported: "Updates are only checked in the installed or published app.",
  failed: "The check failed. Are you offline?",
  available: "A new version is loading. The bar at the top offers Reload when it is ready.",
  current: "You have the newest version.",
};

export function AboutSection() {
  const { navigate } = useApp();
  const [result, setResult] = useState<UpdateCheck | "checking" | null>(null);

  async function check() {
    setResult("checking");
    setResult(await checkForUpdate());
  }

  return (
    <>
      <p>CCAR-F Study · version {APP_VERSION}</p>
      {navigator.onLine ? null : (
        <p className="hint">You are offline. Installed, the app still works.</p>
      )}
      <div className="button-row">
        <button
          className="button secondary"
          type="button"
          disabled={result === "checking"}
          onClick={() => void check()}
        >
          Check for update
        </button>
        <button className="link-button" type="button" onClick={() => navigate({ name: "help" })}>
          Read the Help page
        </button>
      </div>
      <p className="hint about-status" role="status">
        {result === "checking" ? "Checking …" : result ? UPDATE_TEXT[result] : ""}
      </p>
      <p className="hint">
        Updating never deletes your progress: it lives in this browser&apos;s storage, not in the
        app files.
      </p>
    </>
  );
}
