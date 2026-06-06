import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const API_TARGET = "http://localhost:8000";

const apiPrefixes = [
  "/auth",
  "/participants",
  "/sessions",
  "/images",
  "/analytics",
  "/export",
  "/questionnaires",
  "/forms",
  "/settings",
  "/scenario-orders",
  "/health",
];

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: Object.fromEntries(
      apiPrefixes.map((prefix) => [
        prefix,
        { target: API_TARGET, changeOrigin: true },
      ]),
    ),
  },
});
