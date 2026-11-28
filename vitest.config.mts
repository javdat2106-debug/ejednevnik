import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/lib/domain/**/*.ts", "src/lib/schema.ts"],
      exclude: ["src/lib/ai/**", "src/lib/i18n/**"],
      thresholds: { lines: 80, statements: 80, functions: 80 },
    },
  },
});
