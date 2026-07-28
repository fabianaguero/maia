import type { AdaptiveStreamSignal, LiveLogCue, LiveLogMarker } from "../../types/monitor";

import type { MonitorLogSignalPoint } from "./monitorLiveStreamSignalTypes";
import type { MonitorSourceObservation } from "./monitorLogSourceTimelineRuntime";

const SIGNAL_CENTER_INDEX = 60;
const SIGNAL_SAMPLE_INTERVAL_MS = 650;

function advanceSignalTimeline(
  previous: MonitorLogSignalPoint[],
  nowMs: number | undefined,
  point: MonitorLogSignalPoint,
): MonitorLogSignalPoint[] {
  const nextBuffer = [...previous];
  const previousCenter = previous[SIGNAL_CENTER_INDEX] ?? { val: 0, heat: 0 };
  const previousTimestamp = previousCenter.observedAtMs;
  const safeNowMs = nowMs ?? Date.now();
  const elapsedMs =
    typeof previousTimestamp === "number" ? Math.max(0, safeNowMs - previousTimestamp) : Infinity;
  const steps = Number.isFinite(elapsedMs)
    ? Math.min(SIGNAL_CENTER_INDEX, Math.floor(elapsedMs / SIGNAL_SAMPLE_INTERVAL_MS))
    : 1;

  if (steps === 0) {
    nextBuffer[SIGNAL_CENTER_INDEX] = {
      val: Math.max(previousCenter.val, point.val),
      heat: Math.max(previousCenter.heat, point.heat),
      observedAtMs: previousTimestamp ?? safeNowMs,
      sourceTimestampMs: point.sourceTimestampMs ?? previousCenter.sourceTimestampMs,
      sequence: Math.max(previousCenter.sequence ?? 0, point.sequence ?? 0) || undefined,
    };
  } else {
    for (let index = 0; index < SIGNAL_CENTER_INDEX; index += 1) {
      nextBuffer[index] =
        previous[index + steps] && index + steps <= SIGNAL_CENTER_INDEX
          ? previous[index + steps]!
          : { val: 0, heat: 0 };
    }
    nextBuffer[SIGNAL_CENTER_INDEX] = { ...point, observedAtMs: safeNowMs };
  }

  for (let index = SIGNAL_CENTER_INDEX + 1; index < previous.length; index += 1) {
    nextBuffer[index] = { val: 0, heat: 0 };
  }
  return nextBuffer;
}

export function advanceActiveLogSignalBuffer(input: {
  previous: MonitorLogSignalPoint[];
  cueBatch: LiveLogCue[];
  anomalyMarkers: LiveLogMarker[];
  reactivityMix: number;
  anomalyMix: number;
  lineCount?: number;
  warningCount?: number;
  errorCount?: number;
  randomValue?: number;
  nowMs?: number;
  adaptiveSignal?: AdaptiveStreamSignal | null;
  sourceObservations?: MonitorSourceObservation[];
}): MonitorLogSignalPoint[] {
  if (input.sourceObservations && input.sourceObservations.length > 0) {
    return input.sourceObservations.reduce((buffer, observation) => {
      const heat = Math.min(
        1,
        (observation.errorCount +
          observation.warningCount * 0.45 +
          observation.anomalyCount * 0.35) /
          Math.max(1, observation.lineCount),
      );
      return advanceSignalTimeline(buffer, observation.observedAtMs, {
        val: Math.min(140, observation.lineCount * 6),
        heat,
        sourceTimestampMs: observation.sourceTimestampMs,
        sequence: observation.sequence,
      });
    }, input.previous);
  }

  const lineCount = input.lineCount ?? 0;
  const warningCount = input.warningCount ?? 0;
  const errorCount = input.errorCount ?? 0;
  const observedValue = Math.min(140, lineCount * 6);
  const observedHeat = Math.min(
    1,
    (errorCount + warningCount * 0.45 + input.anomalyMarkers.length * 0.35) /
      Math.max(1, lineCount),
  );
  return advanceSignalTimeline(input.previous, input.nowMs, {
    val: observedValue,
    heat: observedHeat,
  });
}

export function advanceIdleLogSignalBuffer(input: {
  previous: MonitorLogSignalPoint[];
  nowMs: number;
  idleMix: number;
  effectiveBpm: number | null;
}): MonitorLogSignalPoint[] {
  return input.previous;
}
