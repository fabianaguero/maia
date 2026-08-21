import { describe, expect, it } from "vitest";

import {
  calculateMonitorAudioCorrelation,
  calculateMonitorAudioSignalMetrics,
  monitorAudioAmplitudeToDb,
  sliceMonitorAudioWindow,
} from "../../../src/features/simple/monitorAudioSignalMetricsRuntime";

describe("monitorAudioSignalMetricsRuntime", () => {
  it("measures silence, energy, peaks, clipping, and DC offset", () => {
    expect(calculateMonitorAudioSignalMetrics(new Float32Array())).toEqual({
      rms: 0,
      peak: 0,
      silenceRatio: 1,
      clippedRatio: 0,
      dcOffset: 0,
    });

    const metrics = calculateMonitorAudioSignalMetrics(new Float32Array([0, 0.5, -0.5, 1, -1]));
    expect(metrics.rms).toBeCloseTo(Math.sqrt(2.5 / 5));
    expect(metrics.peak).toBe(1);
    expect(metrics.silenceRatio).toBe(0.2);
    expect(metrics.clippedRatio).toBe(0.4);
    expect(metrics.dcOffset).toBe(0);
  });

  it("calculates normalized correlation without being affected by DC offset", () => {
    const left = new Float32Array([-1, 0, 1, 0]);
    const right = new Float32Array([4, 5, 6, 5]);
    expect(calculateMonitorAudioCorrelation(left, right)).toBeCloseTo(1);
    expect(calculateMonitorAudioCorrelation(left, new Float32Array([6, 5, 4, 5]))).toBeCloseTo(-1);
    expect(calculateMonitorAudioCorrelation(new Float32Array(), right)).toBe(0);
    expect(
      calculateMonitorAudioCorrelation(new Float32Array([1, 1]), new Float32Array([2, 2])),
    ).toBe(0);
  });

  it("slices time windows and converts amplitudes to dBFS", () => {
    const samples = new Float32Array([0, 1, 2, 3, 4, 5]);
    expect(
      Array.from(
        sliceMonitorAudioWindow({ samples, sampleRate: 2, startSeconds: 1, endSeconds: 2.5 }),
      ),
    ).toEqual([2, 3, 4]);
    expect(monitorAudioAmplitudeToDb(1)).toBe(0);
    expect(monitorAudioAmplitudeToDb(0.5)).toBeCloseTo(-6.0206, 3);
    expect(monitorAudioAmplitudeToDb(0)).toBe(-120);
    expect(monitorAudioAmplitudeToDb(Number.NaN)).toBe(-120);
  });
});
