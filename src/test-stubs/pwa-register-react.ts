/* Stands in for the virtual module of vite-plugin-pwa in tests: there is no service worker in jsdom. */
import { useState } from "react";

interface RegisterOptions {
  onRegisteredSW?: (swUrl: string, registration: ServiceWorkerRegistration | undefined) => void;
}

export function useRegisterSW(options?: RegisterOptions) {
  void options;
  const needRefresh = useState(false);
  const offlineReady = useState(false);
  return { needRefresh, offlineReady, updateServiceWorker: () => Promise.resolve() };
}
