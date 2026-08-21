export interface MonitorAudioSignalMetrics {
  rms: number;
  peak: number;
  silenceRatio: number;
  clippedRatio: number;
  dcOffset: number;
}

const DEFAULT_SILENCE_FLOOR = 0.0005;
const DEFAULT_CLIP_FLOOR = 0.999;

export function calculateMonitorAudioSignalMetrics(
  samples: Float32Array,
  options: { silenceFloor?: number; clipFloor?: number } = {},
): MonitorAudioSignalMetrics {
  if (samples.length === 0) {
    return { rms: 0, peak: 0, silenceRatio: 1, clippedRatio: 0, dcOffset: 0 };
  }

  const silenceFloor = Math.max(0, options.silenceFloor ?? DEFAULT_SILENCE_FLOOR);
  const clipFloor = Math.max(0, options.clipFloor ?? DEFAULT_CLIP_FLOOR);
  let squaredTotal = 0;
  let absolutePeak = 0;
  let silentSamples = 0;
  let clippedSamples = 0;
  let signedTotal = 0;

  for (const sample of samples) {
    const absolute = Math.abs(sample);
    squaredTotal += sample * sample;
    signedTotal += sample;
    absolutePeak = Math.max(absolutePeak, absolute);
    if (absolute <= silenceFloor) silentSamples += 1;
    if (absolute >= clipFloor) clippedSamples += 1;
  }

  return {
    rms: Math.sqrt(squaredTotal / samples.length),
    peak: absolutePeak,
    silenceRatio: silentSamples / samples.length,
    clippedRatio: clippedSamples / samples.length,
    dcOffset: signedTotal / samples.length,
  };
}

export function calculateMonitorAudioCorrelation(left: Float32Array, right: Float32Array): number {
  const length = Math.min(left.length, right.length);
  if (length === 0) return 0;

  let leftMean = 0;
  let rightMean = 0;
  for (let index = 0; index < length; index += 1) {
    leftMean += left[index] ?? 0;
    rightMean += right[index] ?? 0;
  }
  leftMean /= length;
  rightMean /= length;

  let numerator = 0;
  let leftEnergy = 0;
  let rightEnergy = 0;
  for (let index = 0; index < length; index += 1) {
    const leftCentered = (left[index] ?? 0) - leftMean;
    const rightCentered = (right[index] ?? 0) - rightMean;
    numerator += leftCentered * rightCentered;
    leftEnergy += leftCentered * leftCentered;
    rightEnergy += rightCentered * rightCentered;
  }

  const denominator = Math.sqrt(leftEnergy * rightEnergy);
  return denominator > 0 ? Math.max(-1, Math.min(1, numerator / denominator)) : 0;
}

export function sliceMonitorAudioWindow(input: {
  samples: Float32Array;
  sampleRate: number;
  startSeconds: number;
  endSeconds: number;
}): Float32Array {
  const sampleRate = Math.max(1, input.sampleRate);
  const start = Math.max(0, Math.floor(input.startSeconds * sampleRate));
  const end = Math.max(
    start,
    Math.min(input.samples.length, Math.floor(input.endSeconds * sampleRate)),
  );
  return input.samples.slice(start, end);
}

export function monitorAudioAmplitudeToDb(amplitude: number): number {
  if (!Number.isFinite(amplitude) || amplitude <= 0) return -120;
  return Math.max(-120, 20 * Math.log10(amplitude));
}
