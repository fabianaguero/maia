import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import { buildMonitorLogSourceTimeline } from "../../../src/features/simple/monitorLogSourceTimelineRuntime";
import { parseMonitorLogLine } from "../../../src/features/simple/monitorLogParsing";
import {
  advanceActiveLogSignalBuffer,
  createMonitorSignalBuffer,
} from "../../../src/features/simple/monitorLiveStreamSignalRuntime";
import { sampleLogWaveOverlay } from "../../../src/features/simple/monitorDeckAnomalySamplingRuntime";

describe("monitorLogSourceTimelineRuntime", () => {
  it("keeps one persistent source-to-session clock across polling batches", () => {
    const firstRaw = [
      "INFO 2026-06-24T21:11:36.200Z ready",
      "ERROR 2026-06-24T21:11:38.200Z failed",
    ];
    const first = buildMonitorLogSourceTimeline(
      firstRaw.map(parseMonitorLogLine),
      10_000,
      firstRaw,
    );
    const previous = first.observations.map((observation) => ({
      observedAtMs: observation.observedAtMs,
      sourceTimestampMs: observation.sourceTimestampMs,
      sequence: observation.sequence,
    }));
    const secondRaw = ["WARN 2026-06-24T21:11:39.200Z slow"];
    const second = buildMonitorLogSourceTimeline(
      secondRaw.map(parseMonitorLogLine),
      15_000,
      secondRaw,
      previous,
    );

    expect(first.observations.map((observation) => observation.observedAtMs)).toEqual([
      8_000, 10_000,
    ]);
    expect(second.observations[0]).toEqual(
      expect.objectContaining({ observedAtMs: 11_000, sequence: 3 }),
    );
  });

  it("uses arrival time when the source has no timestamp", () => {
    const raw = ["plain unstructured event"];
    const result = buildMonitorLogSourceTimeline(raw.map(parseMonitorLogLine), 4_200, raw);

    expect(result.observations[0]).toEqual(
      expect.objectContaining({ observedAtMs: 4_200, lineCount: 1 }),
    );
  });

  it("preserves millisecond cadence from common space-separated log timestamps", () => {
    const raw = ["2026-04-12 20:13:14.336 INFO first", "2026-04-12 20:13:14.798 ERROR second"];
    const result = buildMonitorLogSourceTimeline(raw.map(parseMonitorLogLine), 5_000, raw);

    expect(result.observations.map((observation) => observation.observedAtMs)).toEqual([
      4_538, 5_000,
    ]);
  });

  it("produces a visible raw wave from the real vets-service fixture", () => {
    const raw = readFileSync("test/logs/maia_spring_logs/vets-service.log", "utf8")
      .split("\n")
      .filter(Boolean)
      .slice(0, 17);
    const lines = raw.map(parseMonitorLogLine);
    const timeline = buildMonitorLogSourceTimeline(lines, 10_000, raw);
    const buffer = advanceActiveLogSignalBuffer({
      previous: createMonitorSignalBuffer(),
      cueBatch: [],
      anomalyMarkers: [],
      reactivityMix: 0,
      anomalyMix: 0,
      sourceObservations: timeline.observations,
    });
    const sampled = sampleLogWaveOverlay(buffer, 420, 17_000);

    expect(Math.max(...sampled.map((point) => point.level))).toBeGreaterThan(0.7);
    expect(sampled.filter((point) => point.level > 0).length).toBeGreaterThan(2);
  });
});
