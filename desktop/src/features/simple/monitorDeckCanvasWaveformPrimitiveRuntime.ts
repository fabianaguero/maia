// Rekordbox-style bars: thin (<=2px), dense, and mirrored around a center axis.
const WAVE_BAR_MAX_WIDTH = 2;
const WAVE_BAR_GAP = 1;

export function drawSingleSidedWaveform(
  context: CanvasRenderingContext2D,
  samples: number[],
  width: number,
  baseY: number,
  amplitudeScale: number,
  fillStyle: CanvasGradient | string,
): void {
  if (samples.length === 0) {
    return;
  }

  const stepX = width / Math.max(1, samples.length - 1);
  context.beginPath();
  context.moveTo(0, baseY);

  samples.forEach((value, index) => {
    const x = index * stepX;
    const y = baseY - value * amplitudeScale;
    context.lineTo(x, y);
  });

  context.lineTo(width, baseY);
  context.closePath();
  context.fillStyle = fillStyle;
  context.fill();
}

export function drawWaveContour(
  context: CanvasRenderingContext2D,
  samples: number[],
  width: number,
  centerY: number,
  amplitudeScale: number,
  strokeStyle: string,
  lineWidth: number,
  direction: "top" | "bottom",
): void {
  if (samples.length === 0) {
    return;
  }

  const stepX = width / Math.max(1, samples.length - 1);
  context.beginPath();
  samples.forEach((value, index) => {
    const x = index * stepX;
    const y =
      direction === "top" ? centerY - value * amplitudeScale : centerY + value * amplitudeScale;
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.strokeStyle = strokeStyle;
  context.lineWidth = lineWidth;
  context.stroke();
}

function drawWaveBandStack(input: {
  context: CanvasRenderingContext2D;
  x: number;
  barWidth: number;
  centerY: number;
  sign: 1 | -1;
  lowHeight: number;
  midHeight: number;
  highHeight: number;
  lowColor: string;
  midColor: string;
  highColor: string;
}): void {
  const { context, x, barWidth, centerY, sign } = input;
  const bands: Array<[number, string]> = [
    [input.lowHeight, input.lowColor],
    [input.midHeight, input.midColor],
    [input.highHeight, input.highColor],
  ];

  let offset = 0;
  bands.forEach(([height, color]) => {
    if (height <= 0) {
      return;
    }
    const top = sign === 1 ? centerY - offset - height : centerY + offset;
    context.fillStyle = color;
    context.fillRect(x, top, barWidth, height);
    offset += height;
  });
}

export function drawRekordboxWaveformBars(input: {
  context: CanvasRenderingContext2D;
  samples: number[];
  width: number;
  centerY: number;
  amplitudeScale: number;
  lowColor: string;
  midColor: string;
  highColor: string;
  symmetric?: boolean;
}): void {
  if (input.samples.length === 0) return;

  const stepX = input.width / input.samples.length;
  const barWidth = Math.max(1, Math.min(WAVE_BAR_MAX_WIDTH, stepX - WAVE_BAR_GAP));
  const mirrored = input.symmetric !== false;

  input.samples.forEach((sample, index) => {
    const previous = input.samples[Math.max(0, index - 1)] ?? sample;
    const next = input.samples[Math.min(input.samples.length - 1, index + 1)] ?? sample;
    const energy = Math.max(0.025, Math.min(1, sample));
    const transient = Math.min(1, Math.abs(sample - previous) * 4 + Math.abs(next - sample) * 3);
    const totalHeight = energy * input.amplitudeScale;
    const lowHeight = totalHeight * (0.48 + energy * 0.12);
    const midHeight = totalHeight * (0.24 + transient * 0.18);
    const highHeight = Math.max(1, totalHeight - lowHeight - midHeight);
    const x = index * stepX + Math.max(0, (stepX - barWidth) / 2);
    const bandInput = {
      context: input.context,
      x,
      barWidth,
      centerY: input.centerY,
      lowHeight,
      midHeight,
      highHeight,
      lowColor: input.lowColor,
      midColor: input.midColor,
      highColor: input.highColor,
    };

    drawWaveBandStack({ ...bandInput, sign: 1 });
    if (mirrored) {
      drawWaveBandStack({ ...bandInput, sign: -1 });
    }
  });
}
