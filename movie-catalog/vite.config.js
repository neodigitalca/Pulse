import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  css: {
    postcss: "./postcss.config.js",
  },
  server: {
    port: 5174,
    proxy: {
      "/api": `http://127.0.0.1:${process.env.PORT || 8788}`,
    },
  },
});
