import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // the real module comes from vite-plugin-pwa, which only the app build loads
    alias: {
      "virtual:pwa-register/react": decodeURIComponent(
        new URL("./src/test-stubs/pwa-register-react.ts", import.meta.url).pathname,
      ),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
