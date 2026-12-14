/* Settings of the service worker and the manifest (vite-plugin-pwa), kept out of vite.config.ts so tests can read them.
   The caches are named after the app version: a new version starts fresh caches and sw-cleanup.js removes the old
   ones, also the cache of the old app (before the migration it was named "ccarf-<version>" without a suffix). */
import type { VitePWAOptions } from "vite-plugin-pwa";

export const APP_BASE = "/ccar-f-study/";
export const CACHE_PREFIX = "ccarf-";
export const CLEANUP_SCRIPT = "sw-cleanup.js";

export function cacheId(version: string): string {
  return `${CACHE_PREFIX}${version}`;
}

// Runs inside the service worker: deletes every cache of this app that does not belong to the current version
export function cleanupScriptSource(version: string): string {
  return `const KEEP = ${JSON.stringify(`${cacheId(version)}-`)};
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name.startsWith(${JSON.stringify(CACHE_PREFIX)}) && !name.startsWith(KEEP))
          .map((name) => caches.delete(name)),
      ),
    ),
  );
});
`;
}

export function pwaOptions(version: string): Partial<VitePWAOptions> {
  return {
    // "prompt": the new version waits until the learner presses Reload in the update bar
    registerType: "prompt",
    injectRegister: false,
    includeAssets: ["icons/apple-touch-icon.png", "icons/icon.svg"],
    manifest: {
      name: "CCAR-F Study",
      short_name: "CCAR-F",
      description: "Practice questions for the Claude Certified Architect – Foundations exam.",
      start_url: APP_BASE,
      scope: APP_BASE,
      display: "standalone",
      background_color: "#f2f4f5",
      theme_color: "#0f6b63",
      icons: [
        { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        {
          src: "icons/icon-maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
        { src: "icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      ],
    },
    workbox: {
      cacheId: cacheId(version),
      cleanupOutdatedCaches: true,
      globPatterns: ["**/*.{js,css,html,svg,png,webmanifest,woff2}"],
      importScripts: [CLEANUP_SCRIPT],
      navigateFallback: `${APP_BASE}index.html`,
    },
  };
}
