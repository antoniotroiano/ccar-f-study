import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// GitHub Pages serves the app under /ccar-f-study/, so all asset paths need this prefix.
export default defineConfig({
  base: "/ccar-f-study/",
  plugins: [react()],
});
