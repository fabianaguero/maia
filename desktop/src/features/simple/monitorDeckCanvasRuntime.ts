export const MONITOR_TRACK_STRIP_MULTIPLIER = 3;

export interface MonitorDeckCanvasSize {
  width: number;
  height: number;
  dpr: number;
}

export interface MonitorDeckOverviewLayout {
  trackFloorY: number;
  trackAmplitude: number;
  anomalyBandTop: number;
  anomalyBandHeight: number;
}

export interface MonitorDeckMainLayout {
  headerInset: number;
  footerInset: number;
  deckHeight: number;
  trackBaseY: number;
  trackAmplitude: number;
  logBaseY: number;
  logAmplitude: number;
  separatorY: number;
  centerBandHeight: number;
}

export function resolveMonitorDeckCanvasSize(input: {
  width: number;
  height: number;
  dpr?: number;
}): MonitorDeckCanvasSize {
  return {
    width: Math.max(1, Math.floor(input.width)),
    height: Math.max(1, Math.floor(input.height)),
    dpr: input.dpr && Number.isFinite(input.dpr) && input.dpr > 0 ? input.dpr : 1,
  };
}

export function buildMonitorOverviewLayout(
  width: number,
  height: number,
): MonitorDeckOverviewLayout {
  const safeHeight = Math.max(1, height);
  const trackFloorY = Math.max(14, safeHeight * 0.58);
  const anomalyBandTop = Math.max(trackFloorY + 3, safeHeight * 0.68);

  return {
    trackFloorY,
    trackAmplitude: Math.max(7, trackFloorY - 6),
    anomalyBandTop,
    anomalyBandHeight: Math.max(6, safeHeight - anomalyBandTop - 3),
  };
}

// The stage reserves a thin strip at the top for the timeline ruler overlay and
// a thin strip at the bottom for the time-direction legend. Everything in
// between belongs to the two waveform lanes, so both insets stay small and
// bounded: a large fixed header floor would leave the lanes squeezed into a
// sliver near the bottom of a tall stage.
const DECK_HEADER_MIN_INSET = 12;
const DECK_HEADER_MAX_INSET = 26;
const DECK_FOOTER_MIN_INSET = 8;
const DECK_FOOTER_MAX_INSET = 18;
// Split point between the track lane (above) and the stream lane (below).
// Mirrors `.monitor-wave-guides__line.separator` in styles.css.
const DECK_LANE_SPLIT_RATIO = 0.52;
// Fraction of each lane the waveform is allowed to occupy, leaving a hairline
// of breathing room against the lane separator.
const DECK_LANE_FILL_RATIO = 0.94;

function clampInset(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function buildMonitorDeckLayout(width: number, height: number): MonitorDeckMainLayout {
  const safeHeight = Math.max(1, height);
  const headerInset = clampInset(safeHeight * 0.1, DECK_HEADER_MIN_INSET, DECK_HEADER_MAX_INSET);
  const footerInset = clampInset(safeHeight * 0.07, DECK_FOOTER_MIN_INSET, DECK_FOOTER_MAX_INSET);
  const deckHeight = Math.max(48, safeHeight - headerInset - footerInset);
  const separatorY = headerInset + deckHeight * DECK_LANE_SPLIT_RATIO;
  const trackLaneHeight = deckHeight * DECK_LANE_SPLIT_RATIO;
  const logLaneHeight = deckHeight - trackLaneHeight;
  const logBaseY = headerInset + deckHeight;

  return {
    headerInset,
    footerInset,
    deckHeight,
    // Track wave is mirrored around its center, so its amplitude spans the
    // whole lane (each half consumes 50% of it).
    trackBaseY: headerInset + trackLaneHeight * 0.5,
    trackAmplitude: trackLaneHeight * DECK_LANE_FILL_RATIO,
    // Stream wave grows upward from the lane floor, so its amplitude is the
    // lane height itself.
    logBaseY,
    logAmplitude: logLaneHeight * DECK_LANE_FILL_RATIO,
    separatorY,
    centerBandHeight: Math.max(2, safeHeight * 0.012),
  };
}

export function resolveMonitorDeckRelativePosition(
  progress: number,
  currentProgress: number,
  multiplier = MONITOR_TRACK_STRIP_MULTIPLIER,
): number {
  return 0.5 + (progress - currentProgress) * multiplier;
}

export function isMonitorDeckRelativePositionVisible(relative: number, padding = 0.08): boolean {
  return relative >= -padding && relative <= 1 + padding;
}

export function resolveMonitorDeckVisibleRange(input: {
  startProgress: number;
  endProgress: number;
  currentProgress: number;
  width: number;
  multiplier?: number;
}): {
  leftX: number;
  rightX: number;
  visibleLeft: number;
  visibleWidth: number;
  isVisible: boolean;
} {
  const multiplier = input.multiplier ?? MONITOR_TRACK_STRIP_MULTIPLIER;
  const leftRelative = resolveMonitorDeckRelativePosition(
    input.startProgress,
    input.currentProgress,
    multiplier,
  );
  const rightRelative = resolveMonitorDeckRelativePosition(
    input.endProgress,
    input.currentProgress,
    multiplier,
  );
  const leftX = leftRelative * input.width;
  const rightX = rightRelative * input.width;
  const visibleLeft = Math.max(0, leftX);
  const visibleWidth = Math.min(input.width, rightX) - visibleLeft;

  return {
    leftX,
    rightX,
    visibleLeft,
    visibleWidth,
    isVisible: visibleWidth > 0 && rightX >= 0 && leftX <= input.width,
  };
}
