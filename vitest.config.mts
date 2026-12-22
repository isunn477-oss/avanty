import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      reporter: ["text", "html"],
      include: ["src/**/*.ts", "api/**/*.ts"],
      exclude: ["api/v1/health.ts"],
    },
  },
});
