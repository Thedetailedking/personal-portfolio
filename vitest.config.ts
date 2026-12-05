import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/server/**/*.ts", "src/app/api/**/*.ts"],
      exclude: ["src/**/*.test.{ts,tsx}"],
      // Structural guard: keep behavioral test coverage at or above the 80% project standard.
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
      },
    },
  },
});
