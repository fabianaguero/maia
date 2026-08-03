import type { Options } from "@wdio/types";

import { sharedWdioConfig } from "./wdio.shared.conf";

const defaultBinary =
  process.platform === "win32"
    ? "./src-tauri/target/debug/maia-desktop.exe"
    : "./src-tauri/target/debug/maia-desktop";
const appBinaryPath = process.env.MAIA_E2E_BINARY ?? defaultBinary;

export const config: Options.Testrunner = {
  ...sharedWdioConfig,
  specs: ["./e2e/native/**/*.e2e.ts"],
  services: [
    [
      "@wdio/tauri-service",
      {
        appBinaryPath,
        driverProvider: "embedded",
        captureBackendLogs: false,
        captureFrontendLogs: false,
        startTimeout: 90_000,
      },
    ],
  ],
  capabilities: [
    {
      browserName: "tauri",
      "tauri:options": { application: appBinaryPath },
    },
  ],
};
