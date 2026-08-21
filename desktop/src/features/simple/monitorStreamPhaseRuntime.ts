export type MonitorStreamPhase = "connecting" | "waiting-first-input" | "receiving" | "idle";

export function resolveMonitorStreamPhase(input: {
  isConnectingMonitor: boolean;
  hasRecentInput: boolean;
  liveLineCount: number;
}): MonitorStreamPhase {
  if (input.isConnectingMonitor) {
    return "connecting";
  }

  if (input.hasRecentInput) {
    return "receiving";
  }

  if (input.liveLineCount > 0) {
    return "idle";
  }

  return "waiting-first-input";
}
