import type { AppTranslations } from "../../i18n/types";

export interface MonitorDeckTransportViewModel {
  playbackLabel: string;
  playbackTitle: string;
  isPlaying: boolean;
  bookmarkLabel: string;
  stopLabel: string;
  statusLabel: string;
  statusTone: "live" | "muted";
}

export function buildMonitorDeckTransportViewModel(input: {
  t: AppTranslations;
  audioStatus: AudioContextState;
  statusTone: "live" | "muted";
  statusLabel: string;
}): MonitorDeckTransportViewModel {
  const isPlaying = input.audioStatus === "running";

  return {
    isPlaying,
    playbackLabel: isPlaying
      ? input.t.simpleMode.monitor.transportPause
      : input.t.simpleMode.monitor.transportPlay,
    playbackTitle: isPlaying
      ? input.t.simpleMode.monitor.transportPauseTitle
      : input.t.simpleMode.monitor.transportPlayTitle,
    bookmarkLabel: input.t.simpleMode.common.bookmarkAnomaly,
    stopLabel: input.t.simpleMode.common.stop,
    statusLabel: input.statusLabel,
    statusTone: input.statusTone,
  };
}
