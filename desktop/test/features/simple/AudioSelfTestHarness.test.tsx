import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AudioSelfTestHarness } from "../../../src/features/simple/AudioSelfTestHarness";
import { runDeterministicMonitorAudioDiagnostic } from "../../../src/features/simple/monitorAudioDiagnosticScenarioRuntime";

const runtime = vi.hoisted(() => ({
  play: vi.fn(),
  render: vi.fn(),
}));

vi.mock("../../../src/features/simple/monitorAudioDiagnosticBrowserRuntime", () => ({
  playMonitorAudioDiagnosticSignature: runtime.play,
  renderMonitorAudioDiagnosticScenario: runtime.render,
}));

describe("AudioSelfTestHarness", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("runs the audible and rendered verification", async () => {
    const context = { resume: vi.fn(), close: vi.fn() };
    vi.stubGlobal(
      "AudioContext",
      vi.fn(() => context),
    );
    runtime.render.mockResolvedValue(runDeterministicMonitorAudioDiagnostic());
    render(<AudioSelfTestHarness />);

    fireEvent.click(screen.getByTestId("run-audio-self-test"));
    await waitFor(() => expect(screen.getByTestId("audio-self-test-result")).toBeInTheDocument());
    expect(screen.getByTestId("audio-self-test-result")).toHaveAttribute("data-passed", "true");
    expect(runtime.play).toHaveBeenCalledWith(context);
  });

  it("shows runtime errors", async () => {
    vi.stubGlobal(
      "AudioContext",
      vi.fn(() => ({ resume: vi.fn(), close: vi.fn() })),
    );
    runtime.render.mockRejectedValue(new Error("offline renderer unavailable"));
    render(<AudioSelfTestHarness />);
    fireEvent.click(screen.getByTestId("run-audio-self-test"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("offline renderer"));
  });
});
