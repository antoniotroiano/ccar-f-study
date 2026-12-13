import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { APP_BASE, CLEANUP_SCRIPT, cleanupScriptSource, pwaOptions } from "./build/pwa";
import packageJson from "./package.json";

// The service worker imports this file to delete the caches of older versions
function cleanupScript(version: string): Plugin {
  return {
    name: "ccarf-sw-cleanup",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: CLEANUP_SCRIPT,
        source: cleanupScriptSource(version),
      });
    },
  };
}

// GitHub Pages serves the app under /ccar-f-study/, so all asset paths need this prefix.
export default defineConfig({
  base: APP_BASE,
  plugins: [react(), cleanupScript(packageJson.version), VitePWA(pwaOptions(packageJson.version))],
});
