import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MonitorAudioDiagnosticsPanel } from "../../../src/features/simple/MonitorAudioDiagnosticsPanel";
import { runDeterministicMonitorAudioDiagnostic } from "../../../src/features/simple/monitorAudioDiagnosticScenarioRuntime";
import { buildMonitorAudioHealthSnapshot } from "../../../src/features/simple/monitorAudioHealthRuntime";

describe("MonitorAudioDiagnosticsPanel", () => {
  afterEach(cleanup);

  it("renders all checks and exposes run/close actions", () => {
    const onRun = vi.fn();
    const onClose = vi.fn();
    const snapshot = buildMonitorAudioHealthSnapshot({
      audioStatus: "running",
      hasTrack: true,
      trackMissing: false,
      trackProgressObserved: true,
      progressGraceElapsed: false,
      isConnectingMonitor: false,
      liveLineCount: 8,
      diagnosticRunning: false,
      diagnostic: runDeterministicMonitorAudioDiagnostic(),
    });

    render(
      <MonitorAudioDiagnosticsPanel
        open={true}
        snapshot={snapshot}
        running={false}
        error={null}
        onRun={onRun}
        onClose={onClose}
      />,
    );

    expect(screen.getByTestId("audio-health-context")).toBeInTheDocument();
    expect(screen.getByTestId("audio-health-engine")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("run-audio-diagnostic"));
    fireEvent.click(screen.getByRole("button", { name: "Close audio diagnostics" }));
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides when closed and reports failures", () => {
    const snapshot = buildMonitorAudioHealthSnapshot({
      audioStatus: "suspended",
      hasTrack: true,
      trackMissing: false,
      trackProgressObserved: false,
      progressGraceElapsed: true,
      isConnectingMonitor: false,
      liveLineCount: 0,
      diagnosticRunning: true,
      diagnostic: null,
    });
    const { rerender } = render(
      <MonitorAudioDiagnosticsPanel
        open={false}
        snapshot={snapshot}
        running={false}
        error={null}
        onRun={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("monitor-audio-diagnostics")).not.toBeInTheDocument();

    rerender(
      <MonitorAudioDiagnosticsPanel
        open={true}
        snapshot={snapshot}
        running={true}
        error="OfflineAudioContext unavailable"
        onRun={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("OfflineAudioContext unavailable");
    expect(screen.getByTestId("run-audio-diagnostic")).toBeDisabled();
  });
});
