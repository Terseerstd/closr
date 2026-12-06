import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: { "@": root },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      PAYSTACK_SECRET_KEY: "sk_test_unit",
      PAYSTACK_CURRENCY: "NGN",
      PAYSTACK_PLAN_STARTUP: "PLN_startup",
      PAYSTACK_PLAN_PROFESSIONAL: "PLN_pro",
      JWT_SECRET: "unit-test-secret-at-least-16-chars",
      MONGODB_URI: "mongodb://127.0.0.1:1/unit-tests-never-connect",
    },
  },
});
