import { defineConfig, devices } from "@playwright/test";

const PROCESS_ENV = process.env;

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    locale: "fr-FR",
  },
  webServer: {
    command: "npm run build && npm run e2e:db && npm run e2e:serve",
    url: "http://localhost:3000/connexion",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      ...PROCESS_ENV,
      // Services du socle requis (voir docs/socle-estin.md) : Keycloak du realm estin (P1)
      // et API du référentiel (P2 : maquette de données 4011 ou service réel).
      IDENTITY_ISSUER_URL:
        process.env.IDENTITY_ISSUER_URL ?? "http://localhost:8080/realms/estin",
      IDENTITY_WEB_BASE_URL:
        process.env.IDENTITY_WEB_BASE_URL ?? "http://localhost:3000",
      IDENTITY_SESSION_SECRET:
        process.env.IDENTITY_SESSION_SECRET ??
        "dev-identity-session-secret-0123456789abcdef",
      CORE_DATA_URL: process.env.CORE_DATA_URL ?? "http://localhost:4011",
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
