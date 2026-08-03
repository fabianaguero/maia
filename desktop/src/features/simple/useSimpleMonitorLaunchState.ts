import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";

import type { AppTranslations } from "../../i18n/types";
import type { LibraryTrack, RepositoryAnalysis } from "../../types/library";
import {
  resolveImmediatePreviewAudioUrl,
  resolvePreviewAudioBlobUrl,
  revokePreviewAudioUrl,
} from "../../utils/audioPreview";
import { resolvePlayableTrackPath } from "../../utils/track";
import { buildMonitorSourceCopy } from "./monitorSourceOptions";
import type { MonitorLaunchSource } from "../../types/monitorLaunch";
import { useCodeProjectsState } from "../library/useCodeProjectsState";
import { executeSimpleMonitorStartRequest } from "./simpleMonitorInteractionRuntime";
import {
  buildSimpleMonitorLaunchSelectorInput,
  buildSimpleMonitorLaunchStateResult,
  buildSimpleMonitorStartRequestInput,
} from "./simpleMonitorLaunchStateHookRuntime";
import { useSimpleMonitorSourceSelector } from "./useSimpleMonitorSourceSelector";
import {
  disposePrimedMonitorAudio,
  primeMonitorTrackPlayback,
} from "./monitorTrackPlaybackPrimeRuntime";
import {
  consumePreparedMonitorTrackPlayback,
  disposePreparedMonitorTrackPlayback,
  prepareMonitorTrackPlayback,
} from "./monitorTrackPlaybackPreparationRuntime";

export interface UseSimpleMonitorLaunchStateInput {
  repositories: RepositoryAnalysis[];
  tracks: LibraryTrack[];
  isListening: boolean;
  t: AppTranslations;
  onResumeAudio: () => Promise<void> | void;
  onStartMonitoring: (source: MonitorLaunchSource, trackId?: string) => void | Promise<void>;
}

export function useSimpleMonitorLaunchState({
  repositories,
  tracks,
  isListening,
  t,
  onResumeAudio,
  onStartMonitoring,
}: UseSimpleMonitorLaunchStateInput) {
  const [selectedSoundId, setSelectedSoundId] = useState("");
  const [selectedCodeProjectId, setSelectedCodeProjectId] = useState("");
  const [trackPreparationRetry, setTrackPreparationRetry] = useState(0);
  const [trackPreparation, setTrackPreparation] = useState<{
    path: string | null;
    status: "idle" | "loading" | "ready" | "failed";
  }>({ path: null, status: "idle" });
  const { projects: codeProjects } = useCodeProjectsState();
  const monitorSourceCopy = buildMonitorSourceCopy(t);
  const selector = useSimpleMonitorSourceSelector(
    buildSimpleMonitorLaunchSelectorInput(
      {
        repositories,
        tracks,
        codeProjects,
        isListening,
        t,
        onResumeAudio,
        onStartMonitoring,
      },
      selectedSoundId,
      monitorSourceCopy,
    ),
  );
  const {
    allMonitorSourceOptions,
    filteredMonitorSourceOptions,
    selectedSourceOption,
    canStartSelectedSource,
    sourceEmptyMessage,
    startHint,
    selectedSourceId,
    setSelectedSourceId,
    sourceFilter,
    setSourceFilter,
    isLaunchingMonitor,
    setIsLaunchingMonitor,
  } = selector;
  const codeProjectSourceOptions = (allMonitorSourceOptions ?? []).filter(
    (source) => source.origin === "codeProject",
  );
  const selectedCodeProjectOption =
    codeProjectSourceOptions.find((source) => source.id === selectedCodeProjectId) ?? null;
  const setExclusiveSourceId = useCallback(
    (value: string | ((previous: string) => string)) => {
      setSelectedSourceId((previous) => {
        const next = typeof value === "function" ? value(previous) : value;
        if (next) {
          setSelectedCodeProjectId("");
        }
        return next;
      });
    },
    [setSelectedSourceId],
  );
  const setExclusiveCodeProjectId = useCallback(
    (value: string | ((previous: string) => string)) => {
      setSelectedCodeProjectId((previous) => {
        const next = typeof value === "function" ? value(previous) : value;
        if (next) {
          setSelectedSourceId("");
        }
        return next;
      });
    },
    [setSelectedSourceId],
  );
  const effectiveSelectedSourceOption = selectedCodeProjectOption ?? selectedSourceOption;
  const selectedTrack = tracks.find((track) => track.id === selectedSoundId) ?? null;
  const selectedTrackPlaybackPath = selectedTrack ? resolvePlayableTrackPath(selectedTrack) : null;
  const isSelectedTrackPrepared = Boolean(
    selectedTrackPlaybackPath &&
    trackPreparation.path === selectedTrackPlaybackPath &&
    trackPreparation.status === "ready",
  );
  const canStartSource = selectedCodeProjectOption
    ? Boolean(selectedCodeProjectOption.startable)
    : canStartSelectedSource;
  const effectiveCanStartSelectedSource =
    canStartSource && (!selectedSoundId || isSelectedTrackPrepared);
  const effectiveStartHint =
    selectedTrackPlaybackPath && trackPreparation.status === "loading"
      ? t.simpleMode.setup.startHintPreparingTrack
      : selectedTrackPlaybackPath && trackPreparation.status === "failed"
        ? t.simpleMode.setup.startHintTrackFailed
        : selectedCodeProjectOption && !selectedCodeProjectOption.startable
          ? t.simpleMode.setup.startHintCodeNotConfigured
          : selectedCodeProjectOption && selectedSoundId
            ? t.simpleMode.setup.startHintReady
            : startHint;

  const handleStartMonitoringRequest = async () => {
    const playablePath = selectedTrackPlaybackPath;
    const preparedPlayback = playablePath
      ? consumePreparedMonitorTrackPlayback(playablePath)
      : null;
    const immediatePlaybackUrl =
      preparedPlayback?.playbackUrl ??
      (playablePath ? resolveImmediatePreviewAudioUrl(playablePath) : null);

    if (playablePath && immediatePlaybackUrl) {
      primeMonitorTrackPlayback({
        path: playablePath,
        playbackUrl: immediatePlaybackUrl,
        createAudio: () => new Audio(),
        revokeUrl: revokePreviewAudioUrl,
        warn: (message, error) => console.warn(message, error),
      });
    }

    const didStart = await executeSimpleMonitorStartRequest(
      buildSimpleMonitorStartRequestInput({
        selector: {
          selectedSourceOption: effectiveSelectedSourceOption,
          canStartSelectedSource: effectiveCanStartSelectedSource,
        },
        selectedSoundId,
        onResumeAudio,
        onStartMonitoring,
        setLaunchingImmediate: () =>
          flushSync(() => {
            setIsLaunchingMonitor(true);
          }),
        waitForNextFrame: () =>
          new Promise<void>((resolve) => {
            window.requestAnimationFrame(() => resolve());
          }),
        finishLaunchingOnSuccess: () => setIsLaunchingMonitor(false),
        resetLaunchingOnFailure: () => setIsLaunchingMonitor(false),
      }),
    );
    if (!didStart) {
      disposePrimedMonitorAudio(revokePreviewAudioUrl);
      setTrackPreparationRetry((value) => value + 1);
      console.error("Failed to start monitor from selector");
    }
  };

  useEffect(() => {
    let cancelled = false;

    if (!selectedTrackPlaybackPath || isListening) {
      if (!selectedTrackPlaybackPath) {
        disposePreparedMonitorTrackPlayback(revokePreviewAudioUrl);
        setTrackPreparation({ path: null, status: "idle" });
      }
      return () => {
        cancelled = true;
      };
    }

    setTrackPreparation({ path: selectedTrackPlaybackPath, status: "loading" });
    void prepareMonitorTrackPlayback({
      path: selectedTrackPlaybackPath,
      loadPlaybackUrl: resolvePreviewAudioBlobUrl,
      revokeUrl: revokePreviewAudioUrl,
    }).then(
      (prepared) => {
        if (!cancelled && prepared) {
          setTrackPreparation({ path: selectedTrackPlaybackPath, status: "ready" });
        }
      },
      (error) => {
        if (!cancelled) {
          console.warn("Monitor track preparation failed", error);
          setTrackPreparation({ path: selectedTrackPlaybackPath, status: "failed" });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [isListening, selectedTrackPlaybackPath, trackPreparationRetry]);

  useEffect(
    () => () => {
      disposePreparedMonitorTrackPlayback(revokePreviewAudioUrl);
      disposePrimedMonitorAudio(revokePreviewAudioUrl);
    },
    [],
  );

  return buildSimpleMonitorLaunchStateResult({
    selectedSoundId,
    setSelectedSoundId,
    codeProjectSourceOptions,
    selectedCodeProjectId,
    setSelectedCodeProjectId: setExclusiveCodeProjectId,
    allMonitorSourceOptions,
    filteredMonitorSourceOptions,
    selectedSourceOption,
    canStartSelectedSource: effectiveCanStartSelectedSource,
    sourceEmptyMessage,
    startHint: effectiveStartHint,
    selectedSourceId,
    setSelectedSourceId: setExclusiveSourceId,
    sourceFilter,
    setSourceFilter,
    isLaunchingMonitor,
    handleStartMonitoringRequest,
    setIsLaunchingMonitor,
  });
}
