import { Bookmark, Pause, Play, Square } from "lucide-react";

import { useT } from "../../i18n/I18nContext";
import { buildMonitorDeckTransportViewModel } from "./monitorDeckTransportRuntime";

export interface MonitorDeckTransportRowProps {
  audioStatus: AudioContextState;
  statusLabel: string;
  statusTone: "live" | "muted";
  canBookmark: boolean;
  onTogglePlayback: () => void;
  onBookmark: () => void;
  onStop: () => void;
}

export function MonitorDeckTransportRow({
  audioStatus,
  statusLabel,
  statusTone,
  canBookmark,
  onTogglePlayback,
  onBookmark,
  onStop,
}: Readonly<MonitorDeckTransportRowProps>) {
  const t = useT();
  const viewModel = buildMonitorDeckTransportViewModel({
    t,
    audioStatus,
    statusLabel,
    statusTone,
  });

  return (
    <div className="monitor-deck-transport">
      <button
        type="button"
        className="monitor-deck-transport__btn is-primary"
        onClick={onTogglePlayback}
        title={viewModel.playbackTitle}
        aria-label={viewModel.playbackTitle}
        aria-pressed={viewModel.isPlaying}
      >
        {viewModel.isPlaying ? <Pause size={14} /> : <Play size={14} />}
        {viewModel.playbackLabel}
      </button>
      <button
        type="button"
        className="monitor-deck-transport__btn is-icon"
        onClick={onBookmark}
        disabled={!canBookmark}
        title={viewModel.bookmarkLabel}
        aria-label={viewModel.bookmarkLabel}
      >
        <Bookmark size={14} />
      </button>
      <span className={`monitor-deck-transport__chip is-${viewModel.statusTone}`}>
        <span className="monitor-deck-transport__chip-dot" aria-hidden="true" />
        {viewModel.statusLabel}
      </span>
      <span className="monitor-deck-transport__spacer" />
      <button
        type="button"
        className="monitor-deck-transport__btn is-critical"
        onClick={onStop}
        title={viewModel.stopLabel}
        aria-label={viewModel.stopLabel}
      >
        <Square size={12} />
        {viewModel.stopLabel}
      </button>
    </div>
  );
}
