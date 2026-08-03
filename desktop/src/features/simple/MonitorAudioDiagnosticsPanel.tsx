import { Activity, AudioLines, CircleAlert, CircleCheck, Radio, X } from "lucide-react";

import { useT } from "../../i18n/I18nContext";
import type {
  MonitorAudioHealthCheck,
  MonitorAudioHealthSnapshot,
} from "./monitorAudioHealthRuntime";

const CHECK_ICONS = {
  context: AudioLines,
  track: Radio,
  stream: Activity,
  engine: CircleCheck,
} as const;

export interface MonitorAudioDiagnosticsPanelProps {
  open: boolean;
  snapshot: MonitorAudioHealthSnapshot;
  running: boolean;
  error: string | null;
  onRun: () => void;
  onClose: () => void;
}

function resolveCheckCopy(
  check: MonitorAudioHealthCheck,
  t: ReturnType<typeof useT>,
): { label: string; value: string; detail: string } {
  const copy = t.simpleMode.monitor.diagnostics;
  const label = {
    context: copy.realtimeEngine,
    track: copy.trackPlayback,
    stream: copy.streamCoherence,
    engine: copy.dspScenario,
  }[check.key];
  const detail =
    check.key === "context"
      ? check.tone === "healthy"
        ? copy.contextHealthy
        : copy.contextProblem
      : check.key === "track"
        ? check.tone === "healthy"
          ? copy.trackHealthy
          : check.tone === "warning"
            ? copy.trackAbsent
            : check.tone === "checking"
              ? copy.trackChecking
              : copy.trackProblem
        : check.key === "stream"
          ? check.tone === "healthy"
            ? copy.streamHealthy
            : check.tone === "critical"
              ? copy.streamProblem
              : copy.streamChecking
          : check.tone === "healthy"
            ? copy.engineHealthy
            : check.tone === "critical"
              ? copy.engineProblem
              : check.tone === "checking"
                ? copy.engineRunning
                : copy.enginePending;
  const values: Record<MonitorAudioHealthCheck["status"], string> = {
    "context-running": copy.contextRunningValue,
    "context-paused": copy.contextPausedValue,
    "track-absent": copy.trackAbsentValue,
    "track-missing": copy.trackMissingValue,
    "track-advancing": copy.trackAdvancingValue,
    "track-stalled": copy.trackStalledValue,
    "track-checking": copy.checkingValue,
    "stream-live": copy.linesValue.replace("{count}", check.value.split(" ")[0] ?? "0"),
    "stream-waiting": copy.noDataValue,
    "stream-contradiction": copy.incoherentValue,
    "engine-running": copy.analyzingValue,
    "engine-passed": copy.validatedValue,
    "engine-failed": copy.failedValue,
    "engine-pending": copy.notTestedValue,
  };
  return { label, value: values[check.status], detail };
}

export function MonitorAudioDiagnosticsPanel(props: MonitorAudioDiagnosticsPanelProps) {
  const t = useT();
  if (!props.open) return null;
  const copy = t.simpleMode.monitor.diagnostics;
  const headline =
    props.snapshot.tone === "healthy"
      ? copy.healthyHeadline
      : props.snapshot.tone === "critical"
        ? copy.criticalHeadline
        : props.snapshot.tone === "checking"
          ? copy.checkingHeadline
          : copy.warningHeadline;

  return (
    <section
      className={`monitor-audio-diagnostics is-${props.snapshot.tone}`}
      aria-labelledby="monitor-audio-diagnostics-title"
      data-testid="monitor-audio-diagnostics"
    >
      <header className="monitor-audio-diagnostics__header">
        <div>
          <span className="monitor-audio-diagnostics__eyebrow">{copy.eyebrow}</span>
          <h2 id="monitor-audio-diagnostics-title">{copy.title}</h2>
          <p aria-live="polite">{headline}</p>
        </div>
        <button
          type="button"
          className="monitor-audio-diagnostics__close"
          onClick={props.onClose}
          aria-label={copy.close}
        >
          <X size={16} />
        </button>
      </header>

      <div className="monitor-audio-diagnostics__grid">
        {props.snapshot.checks.map((check) => {
          const Icon = check.tone === "critical" ? CircleAlert : CHECK_ICONS[check.key];
          const checkCopy = resolveCheckCopy(check, t);
          return (
            <article
              key={check.key}
              className={`monitor-audio-diagnostics__check is-${check.tone}`}
              data-testid={`audio-health-${check.key}`}
            >
              <span className="monitor-audio-diagnostics__icon" aria-hidden="true">
                <Icon size={16} />
              </span>
              <span className="monitor-audio-diagnostics__check-copy">
                <span className="monitor-audio-diagnostics__label">{checkCopy.label}</span>
                <strong>{checkCopy.value}</strong>
                <small>{checkCopy.detail}</small>
              </span>
            </article>
          );
        })}
      </div>

      {props.error ? (
        <p className="monitor-audio-diagnostics__error" role="alert">
          {copy.runFailed}: {props.error}
        </p>
      ) : null}

      <footer className="monitor-audio-diagnostics__footer">
        <p>{copy.explanation}</p>
        <button
          type="button"
          className="monitor-audio-diagnostics__run"
          onClick={props.onRun}
          disabled={props.running}
          data-testid="run-audio-diagnostic"
        >
          {props.running ? copy.running : copy.run}
        </button>
      </footer>
    </section>
  );
}
