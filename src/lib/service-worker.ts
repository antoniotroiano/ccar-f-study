/* An installed app that returns from the background does not reload by itself, so it asks for a new version
   whenever the page becomes visible again. Offline, the check fails quietly. Returns a function that stops it. */
export function checkForUpdateOnReturn(
  registration: Pick<ServiceWorkerRegistration, "update">,
): () => void {
  const check = () => {
    if (document.visibilityState === "visible") registration.update().catch(() => undefined);
  };
  document.addEventListener("visibilitychange", check);
  return () => document.removeEventListener("visibilitychange", check);
}

export type UpdateCheck = "unsupported" | "failed" | "available" | "current";

// Asks the service worker for a new version now. "available": a new version is loading or waits, and the
// update bar offers the reload. Nothing is deleted, the progress lives in localStorage.
export async function checkForUpdate(
  container: Pick<ServiceWorkerContainer, "getRegistration"> | undefined = navigator.serviceWorker,
): Promise<UpdateCheck> {
  if (!container) return "unsupported";
  try {
    const registration = await container.getRegistration();
    if (!registration) return "unsupported";
    await registration.update();
    return registration.installing || registration.waiting ? "available" : "current";
  } catch {
    return "failed";
  }
}
