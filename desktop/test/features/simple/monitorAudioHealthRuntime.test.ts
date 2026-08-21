import { describe, expect, it } from "vitest";

import { runDeterministicMonitorAudioDiagnostic } from "../../../src/features/simple/monitorAudioDiagnosticScenarioRuntime";
import { buildMonitorAudioHealthSnapshot } from "../../../src/features/simple/monitorAudioHealthRuntime";

const baseInput = {
  audioStatus: "running" as AudioContextState,
  hasTrack: true,
  trackMissing: false,
  trackProgressObserved: true,
  progressGraceElapsed: false,
  isConnectingMonitor: false,
  liveLineCount: 12,
  diagnosticRunning: false,
  diagnostic: runDeterministicMonitorAudioDiagnostic(),
};

describe("monitorAudioHealthRuntime", () => {
  it("reports a healthy chain when all signals agree", () => {
    const snapshot = buildMonitorAudioHealthSnapshot(baseInput);
    expect(snapshot.tone).toBe("healthy");
    expect(snapshot.checks).toHaveLength(4);
  });

  it("detects a stalled or missing track and suspended context", () => {
    expect(
      buildMonitorAudioHealthSnapshot({
        ...baseInput,
        audioStatus: "suspended",
        trackProgressObserved: false,
        progressGraceElapsed: true,
      }).tone,
    ).toBe("critical");
    expect(
      buildMonitorAudioHealthSnapshot({ ...baseInput, hasTrack: false }).checks.find(
        (check) => check.key === "track",
      )?.tone,
    ).toBe("warning");
    expect(
      buildMonitorAudioHealthSnapshot({ ...baseInput, trackMissing: true }).checks.find(
        (check) => check.key === "track",
      )?.status,
    ).toBe("track-missing");
  });

  it("detects UI/stream contradictions and pending checks", () => {
    const contradiction = buildMonitorAudioHealthSnapshot({
      ...baseInput,
      isConnectingMonitor: true,
      liveLineCount: 3,
    });
    const pending = buildMonitorAudioHealthSnapshot({
      ...baseInput,
      liveLineCount: 0,
      trackProgressObserved: false,
      diagnostic: null,
      diagnosticRunning: true,
    });

    expect(contradiction.tone).toBe("critical");
    expect(pending.checks.find((check) => check.key === "stream")?.tone).toBe("checking");
    expect(pending.checks.find((check) => check.key === "engine")?.tone).toBe("checking");
  });
});
