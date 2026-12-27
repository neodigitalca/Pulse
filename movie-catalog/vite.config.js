import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "classic-file-script",
      transformIndexHtml(html) {
        return html
          .replace(' type="module" crossorigin', " defer")
          .replaceAll(" crossorigin", "");
      },
    },
  ],
  css: {
    postcss: "./postcss.config.js",
  },
  build: {
    modulePreload: false,
    rollupOptions: {
      output: {
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "assets/app.js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
  server: {
    port: 5174,
    proxy: {
      "/api": `http://127.0.0.1:${process.env.PORT || 8788}`,
    },
  },
});
