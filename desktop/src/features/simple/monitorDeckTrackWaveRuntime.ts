import { drawRekordboxWaveformBars, drawWaveContour } from "./monitorDeckCanvasDrawRuntime";
import type { MonitorDeckMainCanvasState } from "./monitorDeckMainCanvasRuntime";
import type { buildMonitorDeckCanvasScenePlan } from "./monitorDeckMainCanvasSceneRuntime";

// Mirrored bars consume amplitude in both directions, so each side gets half.
const MIRRORED_AMPLITUDE_RATIO = 0.5;

export function drawMonitorDeckTrackWave(
  context: CanvasRenderingContext2D,
  state: MonitorDeckMainCanvasState,
  width: number,
  _scene: ReturnType<typeof buildMonitorDeckCanvasScenePlan>,
): void {
  const { palette, layout, trackWaveSamples } = state;
  const { trackBaseY, trackAmplitude } = layout;
  const mirroredAmplitude = trackAmplitude * MIRRORED_AMPLITUDE_RATIO;

  context.globalAlpha = 0.94;
  drawRekordboxWaveformBars({
    context,
    samples: trackWaveSamples,
    width,
    centerY: trackBaseY,
    amplitudeScale: mirroredAmplitude,
    lowColor: palette.trackBottomCool,
    midColor: palette.trackTopMid,
    highColor: palette.trackTopWarm,
  });

  drawWaveContour(
    context,
    trackWaveSamples,
    width,
    trackBaseY,
    mirroredAmplitude,
    palette.contourStroke,
    1.2,
    "top",
  );
  drawWaveContour(
    context,
    trackWaveSamples,
    width,
    trackBaseY,
    mirroredAmplitude,
    palette.contourStroke,
    1.2,
    "bottom",
  );
  context.globalAlpha = 1;
}
