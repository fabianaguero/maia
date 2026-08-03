import { useEffect } from "react";

import type { LibraryTrack } from "../../types/library";
import { resolvePreviewAudioUrl } from "../../utils/audioPreview";
import { resolvePlayableTrackPath } from "../../utils/track";
import { shouldBindMonitorBackgroundTrack } from "./monitorTrackAudioOrchestrationRuntime";
import { applyMonitorTrackBackgroundBindingState } from "./monitorTrackBackgroundAudioControllerRuntime";
import { consumePrimedMonitorAudio } from "./monitorTrackPlaybackPrimeRuntime";

interface UseMonitorTrackBackgroundAudioBindingInput {
  audioContext: AudioContext | null;
  isListening: boolean;
  safeRuntime: boolean;
  activeTrack: LibraryTrack | null;
  backgroundAudioRef: { current: HTMLAudioElement | null };
  backgroundAudioUrlRef: { current: string | null };
  backgroundAudioPathRef: { current: string | null };
  ensureBackgroundGraph: (audio: HTMLAudioElement, context: AudioContext) => unknown;
  revokePreviewUrl: (url: string | null | undefined) => void;
}

export function useMonitorTrackBackgroundAudioBinding({
  audioContext,
  isListening,
  safeRuntime,
  activeTrack,
  backgroundAudioRef,
  backgroundAudioUrlRef,
  backgroundAudioPathRef,
  ensureBackgroundGraph,
  revokePreviewUrl,
}: UseMonitorTrackBackgroundAudioBindingInput) {
  useEffect(() => {
    if (
      !shouldBindMonitorBackgroundTrack({
        safeRuntime,
        isListening,
        hasActiveTrack: Boolean(activeTrack),
      })
    ) {
      return;
    }

    let cancelled = false;

    const bindBackgroundTrack = async () => {
      if (!activeTrack) {
        return;
      }

      const playablePath = resolvePlayableTrackPath(activeTrack);
      if (!playablePath) {
        return;
      }

      const primedAudio = consumePrimedMonitorAudio(playablePath);
      if (primedAudio) {
        backgroundAudioRef.current = primedAudio.audio;
        backgroundAudioUrlRef.current = primedAudio.playbackUrl;
        backgroundAudioPathRef.current = playablePath;
        if (audioContext?.state === "suspended") {
          await audioContext.resume();
        }
        if (audioContext?.state === "running") {
          ensureBackgroundGraph(primedAudio.audio, audioContext);
        }
        if (primedAudio.audio.paused || primedAudio.audio.ended) {
          void primedAudio.audio.play().catch((error) => {
            console.warn("Primed monitor track resume failed", error);
          });
        }
        return;
      }

      if (
        backgroundAudioRef.current &&
        backgroundAudioPathRef.current === playablePath &&
        backgroundAudioUrlRef.current
      ) {
        if (audioContext?.state === "suspended") {
          await audioContext.resume();
        }
        if (audioContext?.state === "running") {
          ensureBackgroundGraph(backgroundAudioRef.current, audioContext);
        }
        if (backgroundAudioRef.current.paused || backgroundAudioRef.current.ended) {
          void backgroundAudioRef.current.play().catch((error) => {
            console.warn("Simple monitor background resume failed", error);
          });
        }
        return;
      }

      const playbackUrl = await resolvePreviewAudioUrl(playablePath);
      if (cancelled) {
        revokePreviewUrl(playbackUrl);
        return;
      }

      const bindingState = applyMonitorTrackBackgroundBindingState({
        currentBackgroundAudio: backgroundAudioRef.current,
        currentBackgroundAudioUrl: backgroundAudioUrlRef.current,
        playbackUrl,
        createAudio: () => new Audio(),
        revokePreviewUrl,
        warn: (message, error) => {
          console.warn(message, error);
        },
      });
      backgroundAudioRef.current = bindingState.backgroundAudio;
      backgroundAudioUrlRef.current = bindingState.backgroundAudioUrl;
      backgroundAudioPathRef.current = playablePath;
      if (audioContext?.state === "suspended") {
        await audioContext.resume();
      }
      if (audioContext?.state === "running") {
        ensureBackgroundGraph(bindingState.backgroundAudio, audioContext);
      }
      if (bindingState.backgroundAudio.paused) {
        await bindingState.backgroundAudio.play().catch((error) => {
          console.warn("Simple monitor background playback retry failed", error);
        });
      }
    };

    void bindBackgroundTrack();

    return () => {
      cancelled = true;
    };
  }, [
    activeTrack,
    audioContext,
    backgroundAudioRef,
    backgroundAudioPathRef,
    backgroundAudioUrlRef,
    ensureBackgroundGraph,
    isListening,
    revokePreviewUrl,
    safeRuntime,
  ]);
}
