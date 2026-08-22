import type { BaseAssetRecord, LibraryTrack, RepositoryAnalysis } from "../../types/library";

export type SimpleLibraryAssetKind = "track" | "repository" | "basePack";
export type SimpleLibraryFilter = "all" | SimpleLibraryAssetKind;

export interface SimpleLibraryAssetRow {
  /** Composite id, unique across asset kinds. */
  id: string;
  /** Identifier of the underlying record, unique only within its kind. */
  sourceId: string;
  kind: SimpleLibraryAssetKind;
  title: string;
  subtitle: string;
  bpm: number | null;
  keySignature: string | null;
  /** Normalized 0..1 energy, only produced by track analysis. */
  energyLevel: number | null;
  danceability: number | null;
  durationSeconds: number | null;
  importedAt: string;
  missing: boolean;
}

export interface SimpleLibraryAssetCounts {
  all: number;
  track: number;
  repository: number;
  basePack: number;
}

export const SIMPLE_LIBRARY_EMPTY_VALUE = "—";

export function buildSimpleLibraryRows(
  tracks: LibraryTrack[],
  repositories: RepositoryAnalysis[],
  baseAssets: BaseAssetRecord[],
): SimpleLibraryAssetRow[] {
  const trackRows = tracks.map<SimpleLibraryAssetRow>((track) => ({
    id: `track:${track.id}`,
    sourceId: track.id,
    kind: "track",
    title: track.tags.title || track.title,
    subtitle: track.tags.musicStyleLabel || track.musicStyleLabel,
    bpm: track.analysis.bpm,
    keySignature: track.analysis.keySignature,
    energyLevel: track.analysis.energyLevel,
    danceability: track.analysis.danceability,
    durationSeconds: track.analysis.durationSeconds,
    importedAt: track.analysis.importedAt || track.importedAt,
    missing: track.file.availabilityState === "missing",
  }));

  const repositoryRows = repositories.map<SimpleLibraryAssetRow>((repository) => ({
    id: `repository:${repository.id}`,
    sourceId: repository.id,
    kind: "repository",
    title: repository.title,
    subtitle: repository.sourcePath,
    bpm: repository.suggestedBpm,
    keySignature: null,
    energyLevel: null,
    danceability: null,
    durationSeconds: null,
    importedAt: repository.importedAt,
    missing: false,
  }));

  const basePackRows = baseAssets.map<SimpleLibraryAssetRow>((baseAsset) => ({
    id: `basePack:${baseAsset.id}`,
    sourceId: baseAsset.id,
    kind: "basePack",
    title: baseAsset.title,
    subtitle: baseAsset.categoryLabel,
    bpm: null,
    keySignature: null,
    energyLevel: null,
    danceability: null,
    durationSeconds: null,
    importedAt: baseAsset.importedAt,
    missing: false,
  }));

  return [...trackRows, ...repositoryRows, ...basePackRows];
}

export function countSimpleLibraryRows(rows: SimpleLibraryAssetRow[]): SimpleLibraryAssetCounts {
  return rows.reduce<SimpleLibraryAssetCounts>(
    (counts, row) => {
      counts.all += 1;
      counts[row.kind] += 1;
      return counts;
    },
    { all: 0, track: 0, repository: 0, basePack: 0 },
  );
}

export function filterSimpleLibraryRows(
  rows: SimpleLibraryAssetRow[],
  filter: SimpleLibraryFilter,
  query: string,
): SimpleLibraryAssetRow[] {
  const normalizedQuery = query.trim().toLowerCase();

  return rows.filter((row) => {
    if (filter !== "all" && row.kind !== filter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      row.title.toLowerCase().includes(normalizedQuery) ||
      row.subtitle.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function resolveSimpleLibrarySelection(
  rows: SimpleLibraryAssetRow[],
  selectedRowId: string | null,
): SimpleLibraryAssetRow | null {
  if (rows.length === 0) {
    return null;
  }
  return rows.find((row) => row.id === selectedRowId) ?? rows[0];
}

export function formatSimpleLibraryBpm(bpm: number | null): string {
  if (bpm === null || !Number.isFinite(bpm)) {
    return SIMPLE_LIBRARY_EMPTY_VALUE;
  }
  return String(Math.round(bpm));
}

export function formatSimpleLibraryDuration(durationSeconds: number | null): string {
  if (durationSeconds === null || !Number.isFinite(durationSeconds) || durationSeconds < 0) {
    return SIMPLE_LIBRARY_EMPTY_VALUE;
  }
  const totalSeconds = Math.round(durationSeconds);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatSimpleLibraryPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return SIMPLE_LIBRARY_EMPTY_VALUE;
  }
  return `${Math.round(clampUnitRange(value) * 100)}%`;
}

export function resolveSimpleLibraryEnergyWidth(value: number | null): number {
  if (value === null || !Number.isFinite(value)) {
    return 0;
  }
  return Math.round(clampUnitRange(value) * 100);
}

function clampUnitRange(value: number): number {
  return Math.min(1, Math.max(0, value));
}
