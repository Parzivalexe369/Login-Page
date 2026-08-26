import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* GitHub Pages serves a project site from /<repo>/, so built asset URLs need
   that prefix. The dev server still runs at / — applying the prefix there
   would move the app to http://localhost:5173/Login-Page/. */
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  /* `vite preview` reports command as "serve", so it needs isPreview too —
     without it, preview serves at / while the built HTML asks for
     /Login-Page/, and every asset 404s. */
  base: command === "build" || isPreview ? "/Login-Page/" : "/",
  server: { port: 5173 }
}));
