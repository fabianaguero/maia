import type { MonitorDeckControls } from "./monitorDeckControls";
import type { MonitorLogSignalPoint } from "./monitorLiveStreamRuntime";

export function buildMonitorLiveStreamIdleMotionTickState(_input: {
  nowMs: number;
  lastStreamEventAtMs: number;
  idleHoldMs: number;
  controls: MonitorDeckControls;
  liveSuggestedBpm: number | null;
  trackBpm: number | null;
  previous: MonitorLogSignalPoint[];
}): MonitorLogSignalPoint[] | null {
  return null;
}
