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
