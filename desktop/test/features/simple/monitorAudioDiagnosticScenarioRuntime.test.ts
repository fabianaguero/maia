import { describe, expect, it } from "vitest";

import {
  applyMonitorAudioDiagnosticMutation,
  buildMonitorAudioDiagnosticReference,
  evaluateMonitorAudioDiagnosticScenario,
  runDeterministicMonitorAudioDiagnostic,
} from "../../../src/features/simple/monitorAudioDiagnosticScenarioRuntime";

describe("monitorAudioDiagnosticScenarioRuntime", () => {
  it("builds a deterministic normal-anomaly-recovery signal that passes", () => {
    const first = buildMonitorAudioDiagnosticReference(1_000, 12);
    const second = buildMonitorAudioDiagnosticReference(1_000, 12);
    expect(first).toEqual(second);

    const output = applyMonitorAudioDiagnosticMutation(first, 1_000);
    const result = evaluateMonitorAudioDiagnosticScenario({
      reference: first,
      output,
      sampleRate: 1_000,
    });

    expect(result.passed).toBe(true);
    expect(result.baselineCorrelation).toBeGreaterThanOrEqual(0.995);
    expect(result.anomalyCorrelation).toBeLessThanOrEqual(0.985);
    expect(result.recoveryCorrelation).toBeGreaterThanOrEqual(0.995);
    expect(result.outputMetrics.clippedRatio).toBe(0);
  });

  it("rejects silence and a signal that never mutates", () => {
    const reference = buildMonitorAudioDiagnosticReference(1_000, 12);
    const silent = evaluateMonitorAudioDiagnosticScenario({
      reference,
      output: new Float32Array(reference.length),
      sampleRate: 1_000,
    });
    const unchanged = evaluateMonitorAudioDiagnosticScenario({
      reference,
      output: reference,
      sampleRate: 1_000,
    });

    expect(silent.passed).toBe(false);
    expect(silent.checks.find((check) => check.key === "signal")?.passed).toBe(false);
    expect(unchanged.passed).toBe(false);
    expect(unchanged.checks.find((check) => check.key === "anomaly")?.passed).toBe(false);
  });

  it("runs the production-size diagnostic", () => {
    const result = runDeterministicMonitorAudioDiagnostic();
    expect(result.passed).toBe(true);
    expect(result.durationSeconds).toBe(12);
  });
});
