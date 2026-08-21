import type { LibraryTrack } from "../../types/library";
import type { LiveLogStreamUpdate } from "../../types/monitor";
import type { MonitorCueBatchPlayer } from "./monitorCueBatchTypes";
import type { MonitorDeckControls } from "./monitorDeckControls";
import type { MonitorTrackMutationInput } from "./monitorAudioMutation";
import type { MonitorLogLine } from "./monitorLogParsing";
import { buildMonitorLiveStreamUpdateState } from "./monitorLiveStreamOrchestrationRuntime";
import type { MonitorLogSignalPoint } from "./monitorLiveStreamRuntime";
import { shouldEmitMonitorCueAccent } from "./monitorLiveStreamRuntime";
import type { WaveformAnomalyMarker } from "./monitorDeckViewModel";

function hasReactiveAlertSignal(update: LiveLogStreamUpdate): boolean {
  return (update.anomalyCount ?? 0) > 0 || (update.anomalyMarkers?.length ?? 0) > 0;
}

function resolveNextBeatAudioTime(input: {
  context: AudioContext;
  audio: HTMLAudioElement;
  bpm: number | null | undefined;
}): number {
  const bpm = input.bpm && input.bpm > 0 ? input.bpm : 120;
  const beatSeconds = 60 / bpm;
  const phaseSeconds = input.audio.currentTime % beatSeconds;
  const delaySeconds = phaseSeconds < 0.012 ? 0 : beatSeconds - phaseSeconds;
  return input.context.currentTime + delaySeconds;
}

export interface ApplyMonitorLiveStreamSubscriptionUpdateInput {
  update: LiveLogStreamUpdate;
  currentTrack: LibraryTrack | null;
  activeAudio: HTMLAudioElement | null;
  currentAudioContext: AudioContext | null;
  fallbackDurationSeconds: number | null;
  fallbackProgress: number;
  controls: MonitorDeckControls;
  maxLiveLines: number;
  liveSuggestedBpm: number | null;
  selectedAnomalyId: string | null;
  previousLiveLines: MonitorLogLine[];
  previousWaveformAnomalies: WaveformAnomalyMarker[];
  previousLogSignalBuffer: MonitorLogSignalPoint[];
  hasBackgroundTrack: boolean;
  audioProbePlayed: boolean;
  lastCueAccentAtMs: number;
  nowMs: number;
  ensureBackgroundGraph: (audio: HTMLAudioElement, context: AudioContext) => unknown;
  applyTrackMutation: (update: MonitorTrackMutationInput) => void;
  playTestTone: () => void;
  playCueBatch: MonitorCueBatchPlayer;
}

export interface ApplyMonitorLiveStreamSubscriptionUpdateResult {
  nextLiveSuggestedBpm: number | null;
  nextAudioProbePlayed: boolean;
  nextLastCueAccentAtMs: number;
  shouldTrackStreamEventAt: boolean;
  nextLiveLines: MonitorLogLine[] | null;
  nextWaveformAnomalies: WaveformAnomalyMarker[] | null;
  nextSelectedAnomalyId: string | null;
  nextLogSignalBuffer: MonitorLogSignalPoint[] | null;
}

export function applyMonitorLiveStreamSubscriptionUpdate(
  input: ApplyMonitorLiveStreamSubscriptionUpdateInput,
): ApplyMonitorLiveStreamSubscriptionUpdateResult {
  const updateState = buildMonitorLiveStreamUpdateState({
    update: input.update,
    currentTrack: input.currentTrack,
    activeAudio: input.activeAudio,
    fallbackDurationSeconds: input.fallbackDurationSeconds,
    fallbackProgress: input.fallbackProgress,
    liveSuggestedBpm: input.liveSuggestedBpm,
    selectedAnomalyId: input.selectedAnomalyId,
    controls: input.controls,
    maxLiveLines: input.maxLiveLines,
    previousLiveLines: input.previousLiveLines,
    previousWaveformAnomalies: input.previousWaveformAnomalies,
    previousLogSignalBuffer: input.previousLogSignalBuffer,
    nowMs: input.nowMs,
  });
  const { cueBatch, hasRealLines, hasMeaningfulUpdate } = updateState.normalizedUpdate;

  const nextAudioProbePlayed = input.audioProbePlayed;
  let nextLastCueAccentAtMs = input.lastCueAccentAtMs;
  const shouldApplyReactiveMutation = hasMeaningfulUpdate && hasReactiveAlertSignal(input.update);

  if (input.currentAudioContext?.state === "running") {
    if (input.activeAudio && shouldApplyReactiveMutation) {
      input.ensureBackgroundGraph(input.activeAudio, input.currentAudioContext);
      input.applyTrackMutation({
        ...input.update,
        scheduledAtAudioTime: resolveNextBeatAudioTime({
          context: input.currentAudioContext,
          audio: input.activeAudio,
          bpm: input.currentTrack?.analysis?.bpm,
        }),
      });
    }
    if (
      shouldEmitMonitorCueAccent({
        update: input.update,
        cueBatch,
        controls: input.controls,
        hasMeaningfulUpdate,
        hasBackgroundTrack: input.hasBackgroundTrack,
        lastCueAccentAtMs: input.lastCueAccentAtMs,
        nowMs: input.nowMs,
      })
    ) {
      nextLastCueAccentAtMs = input.nowMs;
      input.playCueBatch(cueBatch);
    }
  }

  return {
    nextLiveSuggestedBpm: updateState.nextLiveSuggestedBpm,
    nextAudioProbePlayed,
    nextLastCueAccentAtMs,
    shouldTrackStreamEventAt: hasMeaningfulUpdate,
    nextLiveLines: hasRealLines ? updateState.nextLiveLines : null,
    nextWaveformAnomalies: hasRealLines ? updateState.nextWaveformAnomalies : null,
    nextSelectedAnomalyId: hasRealLines
      ? updateState.nextSelectedAnomalyId
      : input.selectedAnomalyId,
    nextLogSignalBuffer: updateState.nextLogSignalBuffer,
  };
}
