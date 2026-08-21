import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  playMonitorAudioDiagnosticSignature,
  renderMonitorAudioDiagnosticScenario,
} from "./monitorAudioDiagnosticBrowserRuntime";
import type { MonitorAudioDiagnosticResult } from "./monitorAudioDiagnosticScenarioRuntime";
import { buildMonitorAudioHealthSnapshot } from "./monitorAudioHealthRuntime";

const PROGRESS_GRACE_MS = 5_000;
const PROGRESS_STALL_MS = 4_000;

export function useMonitorAudioHealth(input: {
  audioContext: AudioContext | null;
  audioStatus: AudioContextState;
  hasTrack: boolean;
  trackMissing: boolean;
  trackElapsedSeconds: number;
  isConnectingMonitor: boolean;
  liveLineCount: number;
  onResumeAudio: () => Promise<void> | void;
}) {
  const {
    audioContext,
    audioStatus,
    hasTrack,
    trackMissing,
    trackElapsedSeconds,
    isConnectingMonitor,
    liveLineCount,
    onResumeAudio,
  } = input;
  const mountedAtRef = useRef(Date.now());
  const latestElapsedRef = useRef(trackElapsedSeconds);
  const previousElapsedRef = useRef(trackElapsedSeconds);
  const lastProgressAtRef = useRef<number | null>(null);
  const [trackProgressObserved, setTrackProgressObserved] = useState(false);
  const [progressGraceElapsed, setProgressGraceElapsed] = useState(false);
  const [diagnosticRunning, setDiagnosticRunning] = useState(false);
  const [diagnostic, setDiagnostic] = useState<MonitorAudioDiagnosticResult | null>(null);
  const [diagnosticError, setDiagnosticError] = useState<string | null>(null);
  latestElapsedRef.current = trackElapsedSeconds;

  useEffect(() => {
    mountedAtRef.current = Date.now();
    previousElapsedRef.current = latestElapsedRef.current;
    lastProgressAtRef.current = null;
    setTrackProgressObserved(false);
    setProgressGraceElapsed(false);
  }, [hasTrack, trackMissing]);

  useEffect(() => {
    const delta = Math.abs(trackElapsedSeconds - previousElapsedRef.current);
    previousElapsedRef.current = trackElapsedSeconds;
    if (delta >= 0.04) {
      lastProgressAtRef.current = Date.now();
      setTrackProgressObserved(true);
      setProgressGraceElapsed(false);
    }
  }, [trackElapsedSeconds]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      const initialGraceExpired = now - mountedAtRef.current >= PROGRESS_GRACE_MS;
      const progressStalled =
        lastProgressAtRef.current !== null && now - lastProgressAtRef.current >= PROGRESS_STALL_MS;
      setProgressGraceElapsed(initialGraceExpired && (!trackProgressObserved || progressStalled));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [trackProgressObserved]);

  const runDiagnostic = useCallback(async () => {
    setDiagnosticRunning(true);
    setDiagnosticError(null);
    try {
      await onResumeAudio();
      if (audioContext) {
        if (audioContext.state === "suspended") await audioContext.resume();
        if (audioContext.state === "running") {
          playMonitorAudioDiagnosticSignature(audioContext);
        }
      }
      const result = await renderMonitorAudioDiagnosticScenario();
      setDiagnostic(result);
      return result;
    } catch (error) {
      setDiagnostic(null);
      setDiagnosticError(error instanceof Error ? error.message : String(error));
      return null;
    } finally {
      setDiagnosticRunning(false);
    }
  }, [audioContext, onResumeAudio]);

  const snapshot = useMemo(
    () =>
      buildMonitorAudioHealthSnapshot({
        audioStatus,
        hasTrack,
        trackMissing,
        trackProgressObserved,
        progressGraceElapsed,
        isConnectingMonitor,
        liveLineCount,
        diagnosticRunning,
        diagnostic,
      }),
    [
      audioStatus,
      diagnostic,
      diagnosticRunning,
      hasTrack,
      isConnectingMonitor,
      liveLineCount,
      progressGraceElapsed,
      trackMissing,
      trackProgressObserved,
    ],
  );

  return { snapshot, diagnosticRunning, diagnosticError, runDiagnostic };
}
