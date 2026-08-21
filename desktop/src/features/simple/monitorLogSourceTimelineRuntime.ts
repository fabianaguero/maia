import type { MonitorLogLine } from "./monitorLogParsing";

export interface MonitorSourceObservation {
  observedAtMs: number;
  lineCount: number;
  warningCount: number;
  errorCount: number;
  anomalyCount: number;
  sourceTimestampMs?: number;
  sequence: number;
}

export function buildMonitorLogSourceTimeline(
  lines: MonitorLogLine[],
  arrivalAtMs: number,
  rawLines: string[] = [],
  previousObservations: Array<{
    observedAtMs?: number;
    sourceTimestampMs?: number;
    sequence?: number;
  }> = [],
) {
  const parsedTimes = lines.map((line, index) => {
    const rawTimestamp = rawLines[index]?.match(
      /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/,
    )?.[0];
    const sourceTimeMs = Date.parse(rawTimestamp ?? line.timestamp);
    return { line, sourceTimeMs: Number.isFinite(sourceTimeMs) ? sourceTimeMs : null };
  });
  const validTimes = parsedTimes.flatMap(({ sourceTimeMs }) =>
    sourceTimeMs === null ? [] : [sourceTimeMs],
  );
  const latestSourceTimeMs = validTimes.length > 0 ? Math.max(...validTimes) : null;
  const previousAnchor = [...previousObservations]
    .reverse()
    .find(
      (point) =>
        typeof point.observedAtMs === "number" && typeof point.sourceTimestampMs === "number",
    );
  const previousSequence = previousObservations.reduce(
    (maximum, point) => Math.max(maximum, point.sequence ?? 0),
    0,
  );
  const sourceClockReset =
    previousAnchor &&
    latestSourceTimeMs !== null &&
    latestSourceTimeMs < previousAnchor.sourceTimestampMs! - 5_000;
  const sourceToSessionOffsetMs =
    previousAnchor && !sourceClockReset
      ? previousAnchor.observedAtMs! - previousAnchor.sourceTimestampMs!
      : latestSourceTimeMs === null
        ? null
        : arrivalAtMs - latestSourceTimeMs;
  const observedAtMsByLineId = new Map<string, number>();
  const buckets = new Map<number, MonitorSourceObservation>();

  parsedTimes.forEach(({ line, sourceTimeMs }, index) => {
    const observedAtMs =
      sourceTimeMs !== null && sourceToSessionOffsetMs !== null
        ? sourceTimeMs + sourceToSessionOffsetMs
        : arrivalAtMs;
    observedAtMsByLineId.set(line.id, observedAtMs);
    const bucket = buckets.get(observedAtMs) ?? {
      observedAtMs,
      lineCount: 0,
      warningCount: 0,
      errorCount: 0,
      anomalyCount: 0,
      sourceTimestampMs: sourceTimeMs ?? undefined,
      sequence: previousSequence + index + 1,
    };
    bucket.lineCount += 1;
    bucket.warningCount += line.level === "warn" ? 1 : 0;
    bucket.errorCount += line.level === "error" ? 1 : 0;
    bucket.anomalyCount += line.isAnomaly ? 1 : 0;
    bucket.sequence = Math.max(bucket.sequence, previousSequence + index + 1);
    buckets.set(observedAtMs, bucket);
  });

  return {
    observations: [...buckets.values()].sort(
      (left, right) => left.observedAtMs - right.observedAtMs,
    ),
    observedAtMsByLineId,
  };
}
