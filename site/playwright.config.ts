import { defineConfig } from "@playwright/test"

/** Opens the built page, so run `npm run build` first. */
export default defineConfig({
  testDir: "tests",
  reporter: "list",
  workers: 1,
  use: { baseURL: "http://localhost:4173" },
  projects: [
    // The flag lets the 3D scenes run on machines without a graphics card.
    { name: "chrome", use: { browserName: "chromium", launchOptions: { args: ["--enable-unsafe-swiftshader"] } } },
    { name: "firefox", use: { browserName: "firefox" } },
    // The engine inside Safari.
    { name: "safari", use: { browserName: "webkit" } },
  ],
  webServer: { command: "npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173" },
})
