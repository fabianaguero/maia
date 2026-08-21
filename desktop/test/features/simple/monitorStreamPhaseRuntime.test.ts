import { describe, expect, it } from "vitest";

import { resolveMonitorStreamPhase } from "../../../src/features/simple/monitorStreamPhaseRuntime";

describe("monitorStreamPhaseRuntime", () => {
  it("keeps connection and activity phases distinct", () => {
    expect(
      resolveMonitorStreamPhase({
        isConnectingMonitor: true,
        hasRecentInput: false,
        liveLineCount: 0,
      }),
    ).toBe("connecting");
    expect(
      resolveMonitorStreamPhase({
        isConnectingMonitor: false,
        hasRecentInput: false,
        liveLineCount: 0,
      }),
    ).toBe("waiting-first-input");
    expect(
      resolveMonitorStreamPhase({
        isConnectingMonitor: false,
        hasRecentInput: true,
        liveLineCount: 4,
      }),
    ).toBe("receiving");
    expect(
      resolveMonitorStreamPhase({
        isConnectingMonitor: false,
        hasRecentInput: false,
        liveLineCount: 4,
      }),
    ).toBe("idle");
  });
});
