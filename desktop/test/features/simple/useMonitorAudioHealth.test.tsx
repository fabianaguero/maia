import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runDeterministicMonitorAudioDiagnostic } from "../../../src/features/simple/monitorAudioDiagnosticScenarioRuntime";
import { useMonitorAudioHealth } from "../../../src/features/simple/useMonitorAudioHealth";

const diagnosticRuntime = vi.hoisted(() => ({
  play: vi.fn(),
  render: vi.fn(),
}));

vi.mock("../../../src/features/simple/monitorAudioDiagnosticBrowserRuntime", () => ({
  playMonitorAudioDiagnosticSignature: diagnosticRuntime.play,
  renderMonitorAudioDiagnosticScenario: diagnosticRuntime.render,
}));

function buildInput(trackElapsedSeconds: number) {
  return {
    audioContext: {
      state: "running",
      resume: vi.fn(),
    } as unknown as AudioContext,
    audioStatus: "running" as AudioContextState,
    hasTrack: true,
    trackMissing: false,
    trackElapsedSeconds,
    isConnectingMonitor: false,
    liveLineCount: 4,
    onResumeAudio: vi.fn(),
  };
}

describe("useMonitorAudioHealth", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("flags a stalled track and clears the failure after real progress", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-02T12:00:00Z"));
    const { result, rerender } = renderHook(
      ({ elapsed }) => useMonitorAudioHealth(buildInput(elapsed)),
      { initialProps: { elapsed: 0 } },
    );

    act(() => vi.advanceTimersByTime(6_000));
    expect(result.current.snapshot.checks.find((check) => check.key === "track")?.tone).toBe(
      "critical",
    );

    rerender({ elapsed: 0.25 });
    expect(result.current.snapshot.checks.find((check) => check.key === "track")?.tone).toBe(
      "healthy",
    );
  });

  it("runs the realtime signature and deterministic renderer", async () => {
    diagnosticRuntime.render.mockResolvedValue(runDeterministicMonitorAudioDiagnostic());
    const input = buildInput(1);
    const { result } = renderHook(() => useMonitorAudioHealth(input));

    await act(async () => {
      await result.current.runDiagnostic();
    });

    expect(input.onResumeAudio).toHaveBeenCalledTimes(1);
    expect(diagnosticRuntime.play).toHaveBeenCalledWith(input.audioContext);
    expect(result.current.snapshot.diagnostic?.passed).toBe(true);
  });

  it("surfaces diagnostic runtime failures", async () => {
    diagnosticRuntime.render.mockRejectedValue("renderer unavailable");
    const { result } = renderHook(() => useMonitorAudioHealth(buildInput(1)));
    await act(async () => {
      await result.current.runDiagnostic();
    });
    expect(result.current.diagnosticError).toBe("renderer unavailable");
  });
});
