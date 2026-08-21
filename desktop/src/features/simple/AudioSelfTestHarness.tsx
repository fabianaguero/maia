import { useState } from "react";

import {
  playMonitorAudioDiagnosticSignature,
  renderMonitorAudioDiagnosticScenario,
} from "./monitorAudioDiagnosticBrowserRuntime";
import type { MonitorAudioDiagnosticResult } from "./monitorAudioDiagnosticScenarioRuntime";

export function AudioSelfTestHarness() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<MonitorAudioDiagnosticResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const context = new AudioContext();
      await context.resume();
      playMonitorAudioDiagnosticSignature(context);
      const nextResult = await renderMonitorAudioDiagnosticScenario();
      setResult(nextResult);
      window.setTimeout(() => void context.close(), 1_000);
    } catch (runtimeError) {
      setResult(null);
      setError(runtimeError instanceof Error ? runtimeError.message : String(runtimeError));
    } finally {
      setRunning(false);
    }
  };

  return (
    <main className="audio-self-test-harness" data-testid="audio-self-test-harness">
      <section className="audio-self-test-harness__console">
        <span className="audio-self-test-harness__eyebrow">Maia QA // deterministic signal</span>
        <h1>Audio chain verification</h1>
        <p>
          A local 12-second render validates audible energy, anomaly-only mutation, headroom, and
          clean recovery.
        </p>
        <button
          type="button"
          onClick={() => void run()}
          disabled={running}
          data-testid="run-audio-self-test"
        >
          {running ? "Rendering…" : "Run audio verification"}
        </button>

        {result ? (
          <div
            className={`audio-self-test-harness__result ${result.passed ? "is-passed" : "is-failed"}`}
            data-testid="audio-self-test-result"
            data-passed={String(result.passed)}
          >
            {result.checks.map((check) => (
              <span key={check.key} data-check={check.key}>
                <small>{check.key}</small>
                <strong>{check.value}</strong>
                <i>{check.passed ? "PASS" : "FAIL"}</i>
              </span>
            ))}
            <output data-testid="audio-self-test-recovery">
              {result.recoveryCorrelation.toFixed(3)}
            </output>
          </div>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
      </section>
    </main>
  );
}
