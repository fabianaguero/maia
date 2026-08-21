export interface MonitorLogSignalPoint {
  val: number;
  heat: number;
  observedAtMs?: number;
  sourceTimestampMs?: number;
  sequence?: number;
}

export function createMonitorSignalBuffer(
  length = 120,
  seed: MonitorLogSignalPoint = { val: 0, heat: 0 },
): MonitorLogSignalPoint[] {
  return Array.from({ length }, () => ({ ...seed }));
}
