import type { MonitorAudioDiagnosticResult } from "./monitorAudioDiagnosticScenarioRuntime";

export type MonitorAudioHealthTone = "healthy" | "warning" | "critical" | "checking";

export interface MonitorAudioHealthCheck {
  key: "context" | "track" | "stream" | "engine";
  status:
    | "context-running"
    | "context-paused"
    | "track-absent"
    | "track-missing"
    | "track-advancing"
    | "track-stalled"
    | "track-checking"
    | "stream-live"
    | "stream-waiting"
    | "stream-contradiction"
    | "engine-running"
    | "engine-passed"
    | "engine-failed"
    | "engine-pending";
  tone: MonitorAudioHealthTone;
  value: string;
  detail: string;
}

export interface MonitorAudioHealthSnapshot {
  tone: MonitorAudioHealthTone;
  headline: string;
  checks: MonitorAudioHealthCheck[];
  diagnostic: MonitorAudioDiagnosticResult | null;
}

const TONE_PRIORITY: Record<MonitorAudioHealthTone, number> = {
  healthy: 0,
  checking: 1,
  warning: 2,
  critical: 3,
};

function resolveOverallTone(checks: MonitorAudioHealthCheck[]): MonitorAudioHealthTone {
  return checks.reduce<MonitorAudioHealthTone>(
    (highest, check) => (TONE_PRIORITY[check.tone] > TONE_PRIORITY[highest] ? check.tone : highest),
    "healthy",
  );
}

export function buildMonitorAudioHealthSnapshot(input: {
  audioStatus: AudioContextState;
  hasTrack: boolean;
  trackMissing: boolean;
  trackProgressObserved: boolean;
  progressGraceElapsed: boolean;
  isConnectingMonitor: boolean;
  liveLineCount: number;
  diagnosticRunning: boolean;
  diagnostic: MonitorAudioDiagnosticResult | null;
}): MonitorAudioHealthSnapshot {
  const contextCheck: MonitorAudioHealthCheck =
    input.audioStatus === "running"
      ? {
          key: "context",
          status: "context-running",
          tone: "healthy",
          value: "running",
          detail: "Motor en tiempo real activo",
        }
      : {
          key: "context",
          status: "context-paused",
          tone: "critical",
          value: input.audioStatus,
          detail: "El motor de audio necesita reactivarse",
        };

  let trackCheck: MonitorAudioHealthCheck;
  if (!input.hasTrack) {
    trackCheck = {
      key: "track",
      status: "track-absent",
      tone: "warning",
      value: "sin pista",
      detail: "La sonificación funciona, pero no hay base musical",
    };
  } else if (input.trackMissing) {
    trackCheck = {
      key: "track",
      status: "track-missing",
      tone: "critical",
      value: "archivo ausente",
      detail: "La pista seleccionada no está disponible",
    };
  } else if (input.trackProgressObserved) {
    trackCheck = {
      key: "track",
      status: "track-advancing",
      tone: "healthy",
      value: "avanzando",
      detail: "El reloj de reproducción progresa",
    };
  } else if (input.progressGraceElapsed) {
    trackCheck = {
      key: "track",
      status: "track-stalled",
      tone: "critical",
      value: "detenida",
      detail: "La sesión está activa pero el reloj de la pista no avanza",
    };
  } else {
    trackCheck = {
      key: "track",
      status: "track-checking",
      tone: "checking",
      value: "verificando",
      detail: "Esperando progreso real de reproducción",
    };
  }

  const streamContradiction = input.isConnectingMonitor && input.liveLineCount > 0;
  const streamCheck: MonitorAudioHealthCheck = streamContradiction
    ? {
        key: "stream",
        status: "stream-contradiction",
        tone: "critical",
        value: "estado incoherente",
        detail: "Hay datos visibles mientras la interfaz todavía indica conexión",
      }
    : input.liveLineCount > 0
      ? {
          key: "stream",
          status: "stream-live",
          tone: "healthy",
          value: `${input.liveLineCount} líneas`,
          detail: "La fuente y la interfaz están sincronizadas",
        }
      : {
          key: "stream",
          status: "stream-waiting",
          tone: "checking",
          value: "sin datos aún",
          detail: "La fuente todavía no entregó su primera ventana",
        };

  const engineCheck: MonitorAudioHealthCheck = input.diagnosticRunning
    ? {
        key: "engine",
        status: "engine-running",
        tone: "checking",
        value: "analizando",
        detail: "Ejecutando patrón normal, anomalía y recuperación",
      }
    : input.diagnostic
      ? {
          key: "engine",
          status: input.diagnostic.passed ? "engine-passed" : "engine-failed",
          tone: input.diagnostic.passed ? "healthy" : "critical",
          value: input.diagnostic.passed ? "validado" : "falló",
          detail: `${input.diagnostic.outputLevelDb.toFixed(1)} dBFS · recuperación ${input.diagnostic.recoveryCorrelation.toFixed(3)}`,
        }
      : {
          key: "engine",
          status: "engine-pending",
          tone: "warning",
          value: "no probado",
          detail: "Ejecutá el autodiagnóstico para validar la cadena DSP",
        };

  const checks = [contextCheck, trackCheck, streamCheck, engineCheck];
  const tone = resolveOverallTone(checks);
  const headline =
    tone === "critical"
      ? "Requiere atención"
      : tone === "warning"
        ? "Operativo con verificaciones pendientes"
        : tone === "checking"
          ? "Verificando señal"
          : "Cadena de audio saludable";

  return { tone, headline, checks, diagnostic: input.diagnostic };
}
