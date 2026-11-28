import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";

const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3100";
const hasBrowser = (prefix: string) => {
  try {
    return fs
      .readdirSync(process.env.PLAYWRIGHT_BROWSERS_PATH || "/opt/pw-browsers")
      .some((d) => d.startsWith(prefix));
  } catch {
    return false;
  }
};

const projects = [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }];
if (process.env.ALL_BROWSERS || hasBrowser("firefox"))
  projects.push({ name: "firefox", use: { ...devices["Desktop Firefox"] } });
if (process.env.ALL_BROWSERS || hasBrowser("webkit"))
  projects.push({ name: "webkit", use: { ...devices["Desktop Safari"] } });

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects,
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npx serve out -l 3100 -L",
        url: "http://localhost:3100",
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
