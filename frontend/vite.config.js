import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Աշխատանքի ժամանակ (npm run dev) Vite-ը /api/... հարցումները ուղարկում է server.js-ին։
// Սերվերի պորտը կարելի է փոխել API_PORT-ով (օրինակ՝ 3001 փորձերի համար)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:" + (process.env.API_PORT || 3000),
    },
  },
});
