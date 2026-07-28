import { useRef, useState } from "react";

import type {
  MonitorLiveStreamControllerRefs,
  MonitorLiveStreamControllerSetters,
} from "./monitorLiveStreamControllerRuntime";
import { createMonitorSignalBuffer, type MonitorLogSignalPoint } from "./monitorLiveStreamRuntime";
import type { WaveformAnomalyMarker } from "./monitorDeckViewModel";
import type { MonitorLogLine } from "./monitorLogParsing";
import { useMonitorLiveStreamStateRefs } from "./useMonitorLiveStreamStateRefs";

export function useMonitorLiveStreamControllerState() {
  const [liveLines, setLiveLines] = useState<MonitorLogLine[]>([]);
  const [logSignalBuffer, setLogSignalBuffer] = useState<MonitorLogSignalPoint[]>(
    createMonitorSignalBuffer(),
  );
  const [liveSuggestedBpm, setLiveSuggestedBpm] = useState<number | null>(null);
  const [waveformAnomalies, setWaveformAnomalies] = useState<WaveformAnomalyMarker[]>([]);
  const [selectedAnomalyId, setSelectedAnomalyId] = useState<string | null>(null);

  const audioProbePlayedRef = useRef(false);
  const lastCueAccentAtRef = useRef(0);
  const lastStreamEventAtRef = useRef<number>(Date.now());
  const {
    liveSuggestedBpmRef,
    liveLinesRef,
    logSignalBufferRef,
    waveformAnomaliesRef,
    selectedAnomalyIdRef,
  } = useMonitorLiveStreamStateRefs({
    liveSuggestedBpm,
    liveLines,
    logSignalBuffer,
    waveformAnomalies,
    selectedAnomalyId,
  });

  const refs: MonitorLiveStreamControllerRefs = {
    liveSuggestedBpmRef,
    liveLinesRef,
    logSignalBufferRef,
    waveformAnomaliesRef,
    selectedAnomalyIdRef,
    audioProbePlayedRef,
    lastCueAccentAtRef,
    lastStreamEventAtRef,
  };

  const setters: MonitorLiveStreamControllerSetters = {
    setLiveLines,
    setLogSignalBuffer,
    setLiveSuggestedBpm,
    setWaveformAnomalies,
    setSelectedAnomalyId,
  };

  return {
    liveLines,
    logSignalBuffer,
    liveSuggestedBpm,
    waveformAnomalies,
    selectedAnomalyId,
    setSelectedAnomalyId,
    refs,
    setters,
  };
}
