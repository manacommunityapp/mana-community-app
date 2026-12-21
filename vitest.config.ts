import path from "node:path";
import { defineConfig } from "vitest/config";

// Standalone test config (kept separate from vite.config.ts so the React
// compiler / babel build plugins don't run during unit tests).
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.{test,spec}.{ts,tsx}", "packages/*/src/**/*.{test,spec}.{ts,tsx}"],
    globals: true,
  },
  resolve: {
    alias: {
      vitest: path.resolve(import.meta.dirname, "src/test-shims/vitest.ts"),
      "@manacommunityapp/types": path.resolve(import.meta.dirname, "packages/mana-types/src/index.ts"),
      "@manacommunityapp/auth-sdk": path.resolve(import.meta.dirname, "packages/mana-auth-sdk/src/index.ts"),
      "@manacommunityapp/api-sdk": path.resolve(import.meta.dirname, "packages/mana-api-sdk/src/index.ts"),
      "@manacommunityapp/ui-kit": path.resolve(import.meta.dirname, "packages/mana-ui-kit/src/index.ts"),
      "@manacommunityapp/config": path.resolve(import.meta.dirname, "packages/mana-config/src/index.ts"),
    },
  },
});
