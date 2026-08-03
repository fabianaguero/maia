import {
  calculateMonitorAudioCorrelation,
  calculateMonitorAudioSignalMetrics,
  monitorAudioAmplitudeToDb,
  sliceMonitorAudioWindow,
  type MonitorAudioSignalMetrics,
} from "./monitorAudioSignalMetricsRuntime";

export const MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE = 24_000;
export const MONITOR_AUDIO_DIAGNOSTIC_DURATION_SECONDS = 12;

export interface MonitorAudioDiagnosticResult {
  passed: boolean;
  durationSeconds: number;
  outputLevelDb: number;
  baselineCorrelation: number;
  anomalyCorrelation: number;
  recoveryCorrelation: number;
  outputMetrics: MonitorAudioSignalMetrics;
  checks: Array<{
    key: "render" | "signal" | "clean" | "anomaly" | "recovery" | "headroom";
    passed: boolean;
    value: string;
  }>;
}

export function buildMonitorAudioDiagnosticReference(
  sampleRate = MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE,
  durationSeconds = MONITOR_AUDIO_DIAGNOSTIC_DURATION_SECONDS,
): Float32Array {
  const length = Math.max(1, Math.floor(sampleRate * durationSeconds));
  const samples = new Float32Array(length);
  const frequencies = [110, 220, 880, 4_800];
  const amplitudes = [0.18, 0.12, 0.08, 0.045];

  for (let index = 0; index < length; index += 1) {
    const time = index / sampleRate;
    const envelope = Math.min(1, time * 8, (durationSeconds - time) * 8);
    let value = 0;
    frequencies.forEach((frequency, frequencyIndex) => {
      value += Math.sin(2 * Math.PI * frequency * time) * (amplitudes[frequencyIndex] ?? 0);
    });
    samples[index] = value * Math.max(0, envelope);
  }

  return samples;
}

export function applyMonitorAudioDiagnosticMutation(
  reference: Float32Array,
  sampleRate = MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE,
): Float32Array {
  const output = new Float32Array(reference.length);
  let previous = 0;

  for (let index = 0; index < reference.length; index += 1) {
    const time = index / sampleRate;
    const source = reference[index] ?? 0;
    const anomalyMix = time >= 4 && time < 7 ? 1 : 0;
    const smoothing = anomalyMix > 0 ? 0.82 : 0.04;
    previous += (source - previous) * (1 - smoothing);
    const shaped = Math.tanh(previous * (1 + anomalyMix * 1.9));
    output[index] = anomalyMix > 0 ? shaped * 0.68 : source;
  }

  return output;
}

function formatCorrelation(value: number): string {
  return `${Math.round(value * 1000) / 1000}`;
}

export function evaluateMonitorAudioDiagnosticScenario(input: {
  reference: Float32Array;
  output: Float32Array;
  sampleRate?: number;
}): MonitorAudioDiagnosticResult {
  const sampleRate = input.sampleRate ?? MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE;
  const window = (samples: Float32Array, startSeconds: number, endSeconds: number) =>
    sliceMonitorAudioWindow({ samples, sampleRate, startSeconds, endSeconds });
  const baselineCorrelation = calculateMonitorAudioCorrelation(
    window(input.reference, 0.75, 3.75),
    window(input.output, 0.75, 3.75),
  );
  const anomalyCorrelation = calculateMonitorAudioCorrelation(
    window(input.reference, 4.25, 6.75),
    window(input.output, 4.25, 6.75),
  );
  const recoveryCorrelation = calculateMonitorAudioCorrelation(
    window(input.reference, 8, 11),
    window(input.output, 8, 11),
  );
  const outputMetrics = calculateMonitorAudioSignalMetrics(input.output);
  const durationSeconds = input.output.length / Math.max(1, sampleRate);
  const outputLevelDb = monitorAudioAmplitudeToDb(outputMetrics.rms);
  const checks: MonitorAudioDiagnosticResult["checks"] = [
    {
      key: "render",
      passed: durationSeconds >= 11.9,
      value: `${durationSeconds.toFixed(1)} s`,
    },
    {
      key: "signal",
      passed: outputMetrics.rms >= 0.02 && outputMetrics.silenceRatio < 0.15,
      value: `${outputLevelDb.toFixed(1)} dBFS`,
    },
    {
      key: "clean",
      passed: baselineCorrelation >= 0.995,
      value: formatCorrelation(baselineCorrelation),
    },
    {
      key: "anomaly",
      passed: anomalyCorrelation <= 0.985,
      value: formatCorrelation(anomalyCorrelation),
    },
    {
      key: "recovery",
      passed: recoveryCorrelation >= 0.995,
      value: formatCorrelation(recoveryCorrelation),
    },
    {
      key: "headroom",
      passed: outputMetrics.peak < 0.98 && outputMetrics.clippedRatio === 0,
      value: `${monitorAudioAmplitudeToDb(outputMetrics.peak).toFixed(1)} dBFS peak`,
    },
  ];

  return {
    passed: checks.every((check) => check.passed),
    durationSeconds,
    outputLevelDb,
    baselineCorrelation,
    anomalyCorrelation,
    recoveryCorrelation,
    outputMetrics,
    checks,
  };
}

export function runDeterministicMonitorAudioDiagnostic(): MonitorAudioDiagnosticResult {
  const reference = buildMonitorAudioDiagnosticReference();
  const output = applyMonitorAudioDiagnosticMutation(reference);
  return evaluateMonitorAudioDiagnosticScenario({ reference, output });
}
