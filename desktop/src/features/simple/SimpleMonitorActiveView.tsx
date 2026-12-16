import type { MouseEvent, PointerEvent, RefObject, UIEvent } from "react";
import { useState } from "react";

import type { MonitorLogLine } from "./monitorLogParsing";
import type {
  AnomalyBurstRegion,
  DeckSelectedMarker,
  OverviewAnomalyMarker,
  buildDeckBeatMarkers,
  buildDeckTimelineMarkers,
} from "./monitorDeckViewModel";
import { MonitorActiveHeader } from "./MonitorActiveHeader";
import { MonitorActiveDeckSection } from "./MonitorActiveDeckSection";
import { MonitorActiveFooter } from "./MonitorActiveFooter";
import { LiveTailPanel } from "./LiveTailPanel";
import { AnomalyDetailsPanel } from "./AnomalyDetailsPanel";
import { useT } from "../../i18n/I18nContext";
import { buildSimpleMonitorActiveViewSections } from "./simpleMonitorActiveViewRuntime";
import { MonitorAudioDiagnosticsPanel } from "./MonitorAudioDiagnosticsPanel";
import { useMonitorAudioHealth } from "./useMonitorAudioHealth";

export interface SimpleMonitorActiveViewProps {
  isConnectingMonitor: boolean;
  hasRecentInput: boolean;
  monitorSourceTitle: string;
  monitorSourcePath: string;
  isAnomalyFilterActive: boolean;
  onToggleAnomalyFilter: () => void;
  onClearAnomalyFilter: () => void;
  totalAnomalies: number;
  uptimeLabel: string;
  onStop: () => void;
  isConsoleExpanded: boolean;
  onToggleConsole?: () => void;
  onRefresh: () => void;
  terminalLinesRef: RefObject<HTMLDivElement | null>;
  onTerminalScroll: (event: UIEvent<HTMLDivElement>) => void;
  liveLines: MonitorLogLine[];
  streamAdapterLabel: string;
  selectedAnomalyId: string | null;
  trackWaveProgress: number;
  onSelectAnomalyLine: (anomalyId: string) => void;
  registerLineRef: (lineId: string, node: HTMLDivElement | null) => void;
  monitorTrackTitle: string;
  monitorHasTrack?: boolean;
  monitorTrackMissing: boolean;
  musicStyleLabel?: string | null;
  deckPresetLabel?: string | null;
  deckBpm: number | null;
  trackElapsedSeconds: number;
  deckRemainingSeconds: number | null;
  selectedDeckMarker: DeckSelectedMarker | null;
  selectedBurstCount: number | null;
  overviewCanvasRef: RefObject<HTMLCanvasElement | null>;
  waveformCanvasRef: RefObject<HTMLCanvasElement | null>;
  waveformStageRef: RefObject<HTMLDivElement | null>;
  anomalyBurstRegions: AnomalyBurstRegion[];
  selectedBurstRegionId: string | null;
  overviewAnomalyMarkers: OverviewAnomalyMarker[];
  overviewWindowLeftPercent: number;
  overviewWindowWidthPercent: number;
  overviewPlayheadLeftPercent: number;
  onOverviewPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onOverviewClick: (event: MouseEvent<HTMLDivElement>) => void;
  onOverviewAnomalyClick: (
    marker: {
      id: string;
      progress: number;
      severity: number;
      timestamp: string;
      message: string;
      leftPercent: number;
    },
    event: MouseEvent<HTMLButtonElement>,
  ) => void;
  onOverviewAnomalyPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  deckTimelineMarkers: ReturnType<typeof buildDeckTimelineMarkers>;
  deckBeatMarkers: ReturnType<typeof buildDeckBeatMarkers>;
  onStagePointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onStageClick: (event: MouseEvent<HTMLDivElement>) => void;
  stageHeightPx: number;
  audioStatus: AudioContextState;
  audioContext: AudioContext | null;
  onResumeAudio: () => Promise<void> | void;
}

export function SimpleMonitorActiveView({ ...props }: SimpleMonitorActiveViewProps) {
  const t = useT();
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const audioHealth = useMonitorAudioHealth({
    audioContext: props.audioContext,
    audioStatus: props.audioStatus,
    hasTrack:
      props.monitorHasTrack ?? (!props.monitorTrackMissing && Boolean(props.monitorTrackTitle)),
    trackMissing: props.monitorTrackMissing,
    trackElapsedSeconds: props.trackElapsedSeconds,
    isConnectingMonitor: props.isConnectingMonitor,
    liveLineCount: props.liveLines.length,
    onResumeAudio: props.onResumeAudio,
  });

  // The transport bookmark reuses the deck's anomaly focus: it pins the latest
  // detected anomaly so the deck marker and the tail scroll to that moment.
  const latestAnomalyId =
    [...props.liveLines].reverse().find((line) => line.anomalyId)?.anomalyId ?? null;

  const handleTogglePlayback = () => {
    if (props.audioContext?.state === "running") {
      void props.audioContext.suspend();
      return;
    }
    void props.onResumeAudio();
  };

  const handleBookmark = () => {
    if (latestAnomalyId) {
      props.onSelectAnomalyLine(latestAnomalyId);
    }
  };

  const { headerProps, deckSectionProps, liveTailProps, footerProps } =
    buildSimpleMonitorActiveViewSections({
      t,
      props,
      transport: {
        canBookmark: Boolean(latestAnomalyId),
        onTogglePlayback: handleTogglePlayback,
        onBookmark: handleBookmark,
      },
    });

  // Find the selected line from liveLines
  const selectedLine = props.selectedAnomalyId
    ? props.liveLines.find((line) => line.anomalyId === props.selectedAnomalyId)
    : null;

  const handleShowLineDetails = (line: typeof selectedLine) => {
    if (line?.anomalyId) {
      props.onSelectAnomalyLine(line.anomalyId);
    }
    setDetailsExpanded(true);
  };

  return (
    <div className="monitor-active">
      <MonitorActiveHeader {...headerProps} />
      <MonitorActiveDeckSection {...deckSectionProps} />
      <LiveTailPanel {...liveTailProps} onShowLineDetails={handleShowLineDetails} />
      <AnomalyDetailsPanel
        selectedLine={selectedLine ?? null}
        isExpanded={detailsExpanded}
        onToggle={() => setDetailsExpanded(!detailsExpanded)}
      />
      <MonitorAudioDiagnosticsPanel
        open={diagnosticsOpen}
        snapshot={audioHealth.snapshot}
        running={audioHealth.diagnosticRunning}
        error={audioHealth.diagnosticError}
        onRun={() => void audioHealth.runDiagnostic()}
        onClose={() => setDiagnosticsOpen(false)}
      />
      <MonitorActiveFooter
        {...footerProps}
        healthTone={audioHealth.snapshot.tone}
        diagnosticsLabel={t.simpleMode.monitor.diagnostics.open}
        onToggleDiagnostics={() => setDiagnosticsOpen((open) => !open)}
      />
    </div>
  );
}
