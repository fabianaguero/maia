import {
  buildMonitorAudioDiagnosticReference,
  evaluateMonitorAudioDiagnosticScenario,
  MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE,
  type MonitorAudioDiagnosticResult,
} from "./monitorAudioDiagnosticScenarioRuntime";

export function playMonitorAudioDiagnosticSignature(context: AudioContext): void {
  const now = context.currentTime + 0.02;
  [164.81, 220, 329.63].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = now + index * 0.14;
    oscillator.type = index === 2 ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(0.08, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.22);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.24);
  });
}

export async function renderMonitorAudioDiagnosticScenario(): Promise<MonitorAudioDiagnosticResult> {
  const reference = buildMonitorAudioDiagnosticReference();
  const context = new OfflineAudioContext(
    1,
    reference.length,
    MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE,
  );
  const buffer = context.createBuffer(1, reference.length, MONITOR_AUDIO_DIAGNOSTIC_SAMPLE_RATE);
  buffer.copyToChannel(new Float32Array(reference), 0);

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const output = context.createGain();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(18_000, 0);
  filter.frequency.setValueAtTime(1_500, 4);
  filter.frequency.setValueAtTime(18_000, 7);
  output.gain.setValueAtTime(1, 0);
  output.gain.setValueAtTime(0.7, 4);
  output.gain.setValueAtTime(1, 7);
  source.connect(filter);
  filter.connect(output);
  output.connect(context.destination);
  source.start(0);

  const rendered = await context.startRendering();
  return evaluateMonitorAudioDiagnosticScenario({
    reference,
    output: rendered.getChannelData(0),
    sampleRate: rendered.sampleRate,
  });
}
