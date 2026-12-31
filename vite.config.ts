import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [solid({ ssr: true })],
  build: {
    target: "es2023",
    cssTarget: ["chrome123", "firefox128", "safari17.5"],
    // The font goes into the page itself: one request, and no swap to shift the text.
    assetsInlineLimit: (file) => file.endsWith(".woff2"),
    copyPublicDir: !isSsrBuild,
    modulePreload: { polyfill: false },
  },
}));
