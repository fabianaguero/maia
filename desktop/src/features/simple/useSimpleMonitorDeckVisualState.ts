import { useEffect, useMemo, useState } from "react";
import { buildSimpleMonitorDeckVisualCanvasEffectsInput } from "./simpleMonitorDeckVisualComposeRuntime";
import { buildSimpleMonitorDeckVisualDerivedState } from "./simpleMonitorDeckVisualRuntime";
import { useSimpleMonitorDeckCanvasEffects } from "./useSimpleMonitorDeckCanvasEffects";
import { useMonitorDeckScrub } from "./useMonitorDeckScrub";
import type { UseSimpleMonitorDeckVisualStateInput } from "./simpleMonitorDeckVisualTypes";

export function useSimpleMonitorDeckVisualState({
  backgroundAudioRef,
  waveformBins,
  waveformAnomalies,
  trackWaveProgress,
  setTrackWaveProgress,
  setTrackElapsedSeconds,
  deckDurationSeconds,
  deckBpm,
  activeBeatGrid,
  logSignalBuffer,
  selectedAnomalyId,
  isConsoleExpanded,
  onToggleConsole,
  onSelectAnomalyForFocus,
  deckVisualPreset,
  waveformScale,
  safeRuntime = false,
}: UseSimpleMonitorDeckVisualStateInput) {
  const [streamClockMs, setStreamClockMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setStreamClockMs(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const {
    visibleWindowSeconds,
    trackWaveSamples,
    deckTimelineMarkers,
    deckBeatMarkers,
    derivedDeckState,
  } = useMemo(
    () =>
      buildSimpleMonitorDeckVisualDerivedState({
        waveformBins,
        waveformAnomalies,
        trackWaveProgress,
        deckDurationSeconds,
        deckBpm,
        activeBeatGrid,
        logSignalBuffer,
        selectedAnomalyId,
        nowMs: streamClockMs,
      }),
    [
      waveformBins,
      waveformAnomalies,
      trackWaveProgress,
      deckDurationSeconds,
      deckBpm,
      activeBeatGrid,
      logSignalBuffer,
      selectedAnomalyId,
      streamClockMs,
    ],
  );
  const scrub = useMonitorDeckScrub({
    backgroundAudioRef,
    waveformAnomalies,
    trackWaveProgress,
    setTrackWaveProgress,
    setTrackElapsedSeconds,
    isConsoleExpanded,
    onToggleConsole,
    onSelectAnomalyForFocus,
  });
  useSimpleMonitorDeckCanvasEffects(
    buildSimpleMonitorDeckVisualCanvasEffectsInput({
      visualState: {
        waveformAnomalies,
        trackWaveProgress,
        deckVisualPreset,
        waveformScale,
        safeRuntime,
      },
      scrub,
      derived: {
        derivedDeckState,
        trackWaveSamples,
      },
    }),
  );

  return {
    ...scrub,
    ...derivedDeckState,
    visibleWindowSeconds,
    trackWaveSamples,
    deckTimelineMarkers,
    deckBeatMarkers,
  };
}
