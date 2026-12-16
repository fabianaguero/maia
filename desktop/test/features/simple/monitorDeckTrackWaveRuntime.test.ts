import { describe, expect, it, vi } from "vitest";

const drawSingleSidedWaveform = vi.fn();
const drawRekordboxWaveformBars = vi.fn();
const drawWaveContour = vi.fn();
const createVerticalGradient = vi.fn(() => ({ addColorStop: vi.fn() }));

vi.mock("../../../src/features/simple/monitorDeckCanvasDrawRuntime", () => ({
  drawSingleSidedWaveform: (...args: unknown[]) => drawSingleSidedWaveform(...args),
  drawRekordboxWaveformBars: (...args: unknown[]) => drawRekordboxWaveformBars(...args),
  drawWaveContour: (...args: unknown[]) => drawWaveContour(...args),
}));

vi.mock("../../../src/features/simple/monitorDeckCanvasGradientRuntime", () => ({
  createVerticalGradient: (...args: unknown[]) => createVerticalGradient(...args),
}));

import { drawMonitorDeckTrackWave } from "../../../src/features/simple/monitorDeckTrackWaveRuntime";
import type { MonitorDeckMainCanvasState } from "../../../src/features/simple/monitorDeckMainCanvasRuntime";

describe("monitorDeckTrackWaveRuntime", () => {
  it("draws mirrored bars and both contours while restoring composite mode", () => {
    const context = {
      globalAlpha: 0,
      globalCompositeOperation: "source-over",
    } as CanvasRenderingContext2D;
    const state = {
      palette: { contourStroke: "#def" },
      layout: { trackBaseY: 82, trackAmplitude: 28 },
      trackWaveSamples: [0.2, 0.5, 0.8],
    } as unknown as MonitorDeckMainCanvasState;
    const scene = {
      track: {
        fillStops: ["fill"],
        glossAmplitudeScale: 0.5,
        glossStops: ["gloss"],
      },
    } as never;

    drawMonitorDeckTrackWave(context, state, 640, scene);

    expect(createVerticalGradient).not.toHaveBeenCalled();
    expect(drawSingleSidedWaveform).not.toHaveBeenCalled();
    expect(drawRekordboxWaveformBars).toHaveBeenCalledWith(
      expect.objectContaining({
        samples: state.trackWaveSamples,
        width: 640,
        centerY: 82,
        amplitudeScale: 14,
      }),
    );
    expect(drawWaveContour).toHaveBeenCalledWith(
      context,
      state.trackWaveSamples,
      640,
      82,
      14,
      "#def",
      1.2,
      "top",
    );
    expect(drawWaveContour).toHaveBeenCalledWith(
      context,
      state.trackWaveSamples,
      640,
      82,
      14,
      "#def",
      1.2,
      "bottom",
    );
    expect(drawWaveContour).toHaveBeenCalledTimes(2);
    expect(context.globalCompositeOperation).toBe("source-over");
  });
});
