// ============================================================
// vite.config.js — Vite Configuration
// ============================================================
// PURPOSE:
//   Configures the Vite development server.
//   The "proxy" setting is the important part:
//
//   When the React app makes a request to "/api/...",
//   Vite forwards it to http://localhost:5000 (our Express server).
//   This avoids CORS issues during development and lets us write
//   cleaner API URLs in our code.
//
//   Without proxy: axios.get("http://localhost:5000/api/items")
//   With proxy:    axios.get("/api/items")   ← cleaner!
// ============================================================

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
