import type { MonitorFooterStatusPillViewModel } from "./monitorFooterViewModel";
import type { MonitorAudioHealthTone } from "./monitorAudioHealthRuntime";

export interface MonitorActiveFooterProps {
  statusPills: MonitorFooterStatusPillViewModel[];
  audioStatus: AudioContextState;
  audioActionLabel?: string;
  onResumeAudio: () => Promise<void> | void;
  healthTone?: MonitorAudioHealthTone;
  diagnosticsLabel?: string;
  onToggleDiagnostics?: () => void;
}

export function MonitorActiveFooter(props: MonitorActiveFooterProps) {
  const showAudioAction = Boolean(props.audioActionLabel);

  return (
    <div className="monitor-footer">
      <div className="monitor-footer__rack">
        <div className="monitor-footer__status">
          {props.statusPills.map((pill) => (
            <span
              key={pill.key}
              className={`monitor-footer__status-pill${pill.tone === "live" ? " is-live" : pill.tone === "muted" ? " is-muted" : ""}`}
            >
              <span className="monitor-footer__status-pill-label">{pill.label}</span>
              <span className="monitor-footer__status-pill-value">{pill.value}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="monitor-footer__actions">
        {props.diagnosticsLabel && props.onToggleDiagnostics ? (
          <button
            type="button"
            className={`monitor-footer__action monitor-footer__action--diagnostics is-${props.healthTone ?? "warning"}`}
            onClick={props.onToggleDiagnostics}
            title={props.diagnosticsLabel}
            aria-label={props.diagnosticsLabel}
            data-testid="open-audio-diagnostics"
          >
            <span className="monitor-footer__health-dot" aria-hidden="true" />
            {props.diagnosticsLabel}
          </button>
        ) : null}
        {showAudioAction ? (
          <button
            type="button"
            className={`monitor-footer__action monitor-footer__action--audio${props.audioStatus === "running" ? " is-live" : ""}`}
            onClick={() => void props.onResumeAudio()}
            title={props.audioActionLabel}
            aria-label={props.audioActionLabel}
          >
            {props.audioActionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
