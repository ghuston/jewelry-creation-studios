import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// The accessibility check scans the exported site in ./out, served by scripts/preview.mjs
// (clean URLs, 404.html and the site-wide headers from public/_headers, including the CSP).
if (!existsSync("out/index.html")) {
  throw new Error("No build found. Run `npm run build` before `npm run test:a11y`.");
}

const baseURL = "http://localhost:4822";

export default defineConfig({
  testDir: "tests/a11y",
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Two workers in CI (the runner has four cores): on one, the launch PR's 448 tests passed the 10 minute cap below
  // (384 passed, 56 did not run). Every test is independent (its own page, storage and mocked routes) and the whole
  // suite already runs on several workers locally.
  workers: process.env.CI ? 2 : undefined,
  // A cap for a run that hangs, not a speed target: each test still has its own 30 second limit. 10 minutes leaves room
  // for growth inside the a11y job's 15 minute limit in ci.yml.
  globalTimeout: 10 * 60 * 1000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL,
    // Animations end in the static design under reduced motion, so scans never catch a half-faded colour.
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 720 } } },
    { name: "mobile", use: { browserName: "chromium", viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
  webServer: {
    command: "npm run preview",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    stderr: "pipe",
  },
});
