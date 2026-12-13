/* Registers the service worker and tells when a new version waits. Reload activates it and reloads the page. */
import { useRegisterSW } from "virtual:pwa-register/react";
import { checkForUpdateOnReturn } from "../lib/service-worker";

export function useUpdateBar(): { isVisible: boolean; reload: () => void } {
  const {
    needRefresh: [isVisible],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) checkForUpdateOnReturn(registration);
    },
  });
  return { isVisible, reload: () => void updateServiceWorker(true) };
}
