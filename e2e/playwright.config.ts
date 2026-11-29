import { defineConfig } from "@playwright/test";

// E2E_PORT moves the test server when 3001 is taken by something else
const PORT = Number(process.env.E2E_PORT) || 3001;

export default defineConfig({
  testDir: "./tests",
  // The first test after the dev server boots also waits for Next to compile the page
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "html",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  webServer: {
    // Short turns and grace period so overtime/skip and abandon-after-grace are
    // testable (turns never auto-pass, so other specs don't notice the clock).
    // SCRABBLE_E2E_HOOKS enables the e2e-set-rack event (deterministic racks).
    // SCOREBOARD_DIR: test rooms are abandoned (and scored) after each test; keep
    // those results out of the real leaderboards.
    command: `cross-env PORT=${PORT} NEXT_DIST_DIR=.next-e2e SCRABBLE_TURN_TIME_LIMIT=15 SCRABBLE_GRACE_PERIOD_MS=10000 SCRABBLE_E2E_HOOKS=1 SCOREBOARD_DIR=.next-e2e pnpm dev`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    cwd: "..",
  },
});
