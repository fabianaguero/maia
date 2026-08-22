import { useEffect, useState } from "react";

import { renderMonitorDeckCanvas, renderMonitorOverviewCanvas } from "./monitorDeckCanvas";
import type { WaveformAnomalyMarker } from "./monitorDeckViewModel";
import {
  buildMonitorDeckCanvasEffectsPlans,
  type BuildMonitorDeckCanvasEffectsPlansInput,
} from "./simpleMonitorDeckCanvasEffectsRuntime";
import type { SimpleMonitorDerivedDeckState } from "./simpleMonitorDeckVisualStateRuntime";

interface UseSimpleMonitorDeckCanvasEffectsInput {
  overviewCanvasRef: { current: HTMLCanvasElement | null };
  waveformCanvasRef: { current: HTMLCanvasElement | null };
  waveformStageRef: { current: HTMLDivElement | null };
  derivedDeckState: SimpleMonitorDerivedDeckState;
  waveformAnomalies: WaveformAnomalyMarker[];
  trackWaveSamples: number[];
  trackWaveProgress: number;
  deckVisualPreset: "passive" | "balanced" | "alert";
  waveformScale: number;
  safeRuntime: boolean;
}

export function useSimpleMonitorDeckCanvasEffects({
  overviewCanvasRef,
  waveformCanvasRef,
  waveformStageRef,
  derivedDeckState,
  waveformAnomalies,
  trackWaveSamples,
  trackWaveProgress,
  deckVisualPreset,
  waveformScale: _waveformScale,
  safeRuntime,
}: UseSimpleMonitorDeckCanvasEffectsInput): void {
  // The stage is user-resizable (`resize: vertical`) and flexes with the deck
  // layout. The canvas backing store is sized in pixels at draw time, so it
  // must be redrawn whenever the stage box changes or it keeps stale, undersized
  // dimensions and stops filling its container.
  const [stageResizeToken, setStageResizeToken] = useState(0);

  useEffect(() => {
    const stage = waveformStageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() => {
      setStageResizeToken((token) => token + 1);
    });
    observer.observe(stage);

    return () => {
      observer.disconnect();
    };
  }, [waveformStageRef]);

  useEffect(() => {
    const { overviewPlan } = buildMonitorDeckCanvasEffectsPlans({
      safeRuntime,
      overviewCanvas: overviewCanvasRef.current,
      waveformCanvas: waveformCanvasRef.current,
      waveformStage: waveformStageRef.current,
      derivedDeckState,
      waveformAnomalies,
      trackWaveSamples,
      trackWaveProgress,
      deckVisualPreset,
    } satisfies BuildMonitorDeckCanvasEffectsPlansInput);
    if (!overviewPlan) {
      return;
    }

    renderMonitorOverviewCanvas(overviewPlan);
  }, [
    deckVisualPreset,
    derivedDeckState,
    overviewCanvasRef,
    trackWaveProgress,
    trackWaveSamples,
    safeRuntime,
    waveformCanvasRef,
    waveformAnomalies,
    waveformStageRef,
  ]);

  useEffect(() => {
    const { waveformPlan } = buildMonitorDeckCanvasEffectsPlans({
      safeRuntime,
      overviewCanvas: overviewCanvasRef.current,
      waveformCanvas: waveformCanvasRef.current,
      waveformStage: waveformStageRef.current,
      derivedDeckState,
      waveformAnomalies,
      trackWaveSamples,
      trackWaveProgress,
      deckVisualPreset,
    } satisfies BuildMonitorDeckCanvasEffectsPlansInput);
    if (!waveformPlan) {
      return;
    }

    renderMonitorDeckCanvas(waveformPlan);
  }, [
    deckVisualPreset,
    derivedDeckState,
    overviewCanvasRef,
    safeRuntime,
    stageResizeToken,
    trackWaveProgress,
    trackWaveSamples,
    waveformAnomalies,
    waveformCanvasRef,
    waveformStageRef,
  ]);
}
