export const sharedWdioConfig = {
  runner: "local" as const,
  maxInstances: 1,
  logLevel: "warn" as const,
  bail: 0,
  waitforTimeout: 15_000,
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 2,
  framework: "mocha" as const,
  reporters: ["spec"],
  mochaOpts: {
    ui: "bdd" as const,
    timeout: 60_000,
  },
  outputDir: "./artifacts/wdio",
  screenshotPath: "./artifacts/wdio/screenshots",
  afterTest: async function (
    _test: unknown,
    _context: unknown,
    result: { passed: boolean },
  ): Promise<void> {
    if (!result.passed) {
      await browser.saveScreenshot(`./artifacts/wdio/screenshots/failure-${Date.now()}.png`);
    }
  },
};
