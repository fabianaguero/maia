import type { Options } from "@wdio/types";

import { sharedWdioConfig } from "./wdio.shared.conf";

export const config: Options.Testrunner = {
  ...sharedWdioConfig,
  specs: ["./e2e/renderer/**/*.e2e.ts"],
  services: [
    [
      "@wdio/tauri-service",
      {
        mode: "browser",
        devServerUrl: process.env.MAIA_E2E_URL ?? "http://127.0.0.1:1421",
      },
    ],
  ],
  capabilities: [{ browserName: "tauri", "wdio:tauriServiceOptions": { mode: "browser" } }],
};
