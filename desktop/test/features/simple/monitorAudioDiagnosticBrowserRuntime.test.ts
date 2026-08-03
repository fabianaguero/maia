import { afterEach, describe, expect, it, vi } from "vitest";

import {
  playMonitorAudioDiagnosticSignature,
  renderMonitorAudioDiagnosticScenario,
} from "../../../src/features/simple/monitorAudioDiagnosticBrowserRuntime";
import {
  applyMonitorAudioDiagnosticMutation,
  buildMonitorAudioDiagnosticReference,
  MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE,
} from "../../../src/features/simple/monitorAudioDiagnosticScenarioRuntime";

describe("monitorAudioDiagnosticBrowserRuntime", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("plays a three-note audible signature", () => {
    const oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> =
      [];
    const context = {
      currentTime: 2,
      destination: {},
      createOscillator: vi.fn(() => {
        const oscillator = {
          type: "sine",
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        oscillators.push(oscillator);
        return oscillator;
      }),
      createGain: vi.fn(() => ({
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      })),
    } as unknown as AudioContext;

    playMonitorAudioDiagnosticSignature(context);
    expect(context.createOscillator).toHaveBeenCalledTimes(3);
    expect(oscillators.every((oscillator) => oscillator.start.mock.calls.length === 1)).toBe(true);
  });

  it("renders and evaluates an offline scenario", async () => {
    const reference = buildMonitorAudioDiagnosticReference();
    const rendered = applyMonitorAudioDiagnosticMutation(reference);
    class FakeOfflineAudioContext {
      destination = {};
      createBuffer() {
        return { copyToChannel: vi.fn() };
      }
      createBufferSource() {
        return { buffer: null, connect: vi.fn(), start: vi.fn() };
      }
      createBiquadFilter() {
        return {
          type: "lowpass",
          Q: { value: 0 },
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
        };
      }
      createGain() {
        return { gain: { setValueAtTime: vi.fn() }, connect: vi.fn() };
      }
      async startRendering() {
        return {
          sampleRate: MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE,
          getChannelData: () => rendered,
        };
      }
    }
    vi.stubGlobal("OfflineAudioContext", FakeOfflineAudioContext);

    const result = await renderMonitorAudioDiagnosticScenario();
    expect(result.passed).toBe(true);
  });
});
