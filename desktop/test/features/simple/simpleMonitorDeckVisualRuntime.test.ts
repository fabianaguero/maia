import { describe, expect, it } from "vitest";

import { buildSimpleMonitorDeckVisualDerivedState } from "../../../src/features/simple/simpleMonitorDeckVisualRuntime";

describe("simpleMonitorDeckVisualRuntime", () => {
  it("builds derived visual deck state from waveform and log data", () => {
    const derived = buildSimpleMonitorDeckVisualDerivedState({
      waveformBins: new Array(64).fill(0.5),
      waveformAnomalies: [
        {
          id: "anomaly-1",
          lineId: "line-1",
          timestamp: "10:00:00",
          message: "timeout",
          severity: 0.8,
          progress: 0.25,
        },
      ],
      trackWaveProgress: 0.2,
      deckDurationSeconds: 240,
      deckBpm: 126,
      activeBeatGrid: [],
      logSignalBuffer: new Array(120).fill(null).map(() => ({ val: 20, heat: 0 })),
      selectedAnomalyId: "anomaly-1",
    });

    expect(derived.visibleWindowSeconds).toBeGreaterThan(0);
    expect(derived.trackWaveSamples.length).toBeGreaterThan(0);
    expect(Array.isArray(derived.deckTimelineMarkers)).toBe(true);
    expect(Array.isArray(derived.deckBeatMarkers)).toBe(true);
    expect(derived.derivedDeckState.overviewWaveSamples.length).toBeGreaterThan(0);
    expect(derived.derivedDeckState.selectedDeckMarker?.id).toBe("anomaly-1");
  });

  it("moves stream observations and their anomaly marker on the same wall-clock axis", () => {
    const input = {
      waveformBins: [0.5],
      waveformAnomalies: [
        {
          id: "anomaly-1",
          lineId: "line-1",
          timestamp: "10:00:00",
          message: "timeout",
          severity: 1,
          progress: 1,
          observedAtMs: 100_000,
        },
      ],
      trackWaveProgress: 0.2,
      deckDurationSeconds: 240,
      deckBpm: 126,
      activeBeatGrid: [],
      logSignalBuffer: [{ val: 140, heat: 1, observedAtMs: 100_000 }],
      selectedAnomalyId: "anomaly-1",
    };

    const atArrival = buildSimpleMonitorDeckVisualDerivedState({ ...input, nowMs: 100_000 });
    const later = buildSimpleMonitorDeckVisualDerivedState({ ...input, nowMs: 110_000 });

    expect(atArrival.derivedDeckState.overviewAnomalyMarkers[0]?.leftPercent).toBe(100);
    expect(later.derivedDeckState.overviewAnomalyMarkers[0]?.leftPercent).toBe(75);
    const arrivalWave = atArrival.derivedDeckState.logWaveOverlay;
    const laterWave = later.derivedDeckState.logWaveOverlay;
    expect(arrivalWave[Math.floor(0.5 * (arrivalWave.length - 1))]?.level).toBe(1);
    expect(laterWave[Math.round(0.25 * (laterWave.length - 1))]?.level).toBe(1);
  });
});
