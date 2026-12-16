import { describe, expect, it } from "vitest";

import type { BaseAssetRecord, LibraryTrack, RepositoryAnalysis } from "../../../src/types/library";
import {
  buildSimpleLibraryRows,
  countSimpleLibraryRows,
  filterSimpleLibraryRows,
  formatSimpleLibraryBpm,
  formatSimpleLibraryDuration,
  formatSimpleLibraryPercent,
  resolveSimpleLibraryEnergyWidth,
  resolveSimpleLibrarySelection,
} from "../../../src/features/simple/simpleLibraryBrowserRuntime";

const track = {
  id: "track-1",
  title: "Nocturne",
  importedAt: "2026-06-25T10:00:00.000Z",
  musicStyleLabel: "Ambient",
  file: { availabilityState: "missing" },
  tags: { title: "Nocturne", musicStyleLabel: "Ambient" },
  analysis: {
    importedAt: "2026-06-25T10:00:00.000Z",
    bpm: 95.6,
    keySignature: "A min",
    energyLevel: 0.4,
    danceability: 0.32,
    durationSeconds: 204,
  },
} as unknown as LibraryTrack;

const repository = {
  id: "repo-1",
  title: "payments-api",
  sourcePath: "/logs/payments.log",
  importedAt: "2026-06-25T10:00:00.000Z",
  suggestedBpm: 126,
} as unknown as RepositoryAnalysis;

const baseAsset = {
  id: "base-1",
  title: "Static Fade",
  categoryLabel: "Drums",
  importedAt: "2026-06-25T10:00:00.000Z",
} as unknown as BaseAssetRecord;

describe("simpleLibraryBrowserRuntime", () => {
  it("builds rows for every asset kind and keeps missing musical fields empty", () => {
    const rows = buildSimpleLibraryRows([track], [repository], [baseAsset]);

    expect(rows.map((row) => row.id)).toEqual([
      "track:track-1",
      "repository:repo-1",
      "basePack:base-1",
    ]);
    expect(rows[0]).toMatchObject({
      kind: "track",
      bpm: 95.6,
      keySignature: "A min",
      missing: true,
    });
    expect(rows[1]).toMatchObject({
      kind: "repository",
      bpm: 126,
      keySignature: null,
      energyLevel: null,
    });
    expect(rows[2]).toMatchObject({ kind: "basePack", bpm: null, durationSeconds: null });
  });

  it("counts, filters and resolves the selected row", () => {
    const rows = buildSimpleLibraryRows([track], [repository], [baseAsset]);

    expect(countSimpleLibraryRows(rows)).toEqual({ all: 3, track: 1, repository: 1, basePack: 1 });
    expect(filterSimpleLibraryRows(rows, "repository", "")).toHaveLength(1);
    expect(filterSimpleLibraryRows(rows, "all", "payments")).toHaveLength(1);
    expect(filterSimpleLibraryRows(rows, "all", "nothing")).toHaveLength(0);
    expect(resolveSimpleLibrarySelection(rows, "basePack:base-1")?.title).toBe("Static Fade");
    expect(resolveSimpleLibrarySelection(rows, "missing")?.id).toBe("track:track-1");
    expect(resolveSimpleLibrarySelection([], null)).toBeNull();
  });

  it("formats table values with a dash fallback", () => {
    expect(formatSimpleLibraryBpm(95.6)).toBe("96");
    expect(formatSimpleLibraryBpm(null)).toBe("—");
    expect(formatSimpleLibraryDuration(204)).toBe("3:24");
    expect(formatSimpleLibraryDuration(null)).toBe("—");
    expect(formatSimpleLibraryPercent(0.4)).toBe("40%");
    expect(formatSimpleLibraryPercent(null)).toBe("—");
    expect(resolveSimpleLibraryEnergyWidth(1.4)).toBe(100);
    expect(resolveSimpleLibraryEnergyWidth(null)).toBe(0);
  });
});
