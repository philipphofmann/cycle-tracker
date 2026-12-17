/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { VitePWA } from "vite-plugin-pwa";

// The working name lives here and in src/lib/brand.ts until the app has a real name.
const NAME = "Cycle";

export default defineConfig({
  // Shown in About, so a tester can see which build runs.
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC") },
  plugins: [
    svelte(),
    VitePWA({
      registerType: "prompt",
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      injectManifest: { globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"] },
      injectRegister: false,
      includeAssets: ["favicon.svg", "fonts/*.woff2"],
      manifest: {
        name: NAME,
        short_name: NAME,
        description: "A private cycle tracker. Your data stays on this device.",
        theme_color: "#170d22",
        background_color: "#170d22",
        display: "standalone",
        orientation: "portrait",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
  base: "./",
  // No inlined assets, so the CSP can stay at font-src 'self'.
  build: { target: "es2022", assetsInlineLimit: 0 },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
  server: { port: 5199 },
});
