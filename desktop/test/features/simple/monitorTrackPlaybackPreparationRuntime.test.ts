import { afterEach, describe, expect, it, vi } from "vitest";

import {
  consumePreparedMonitorTrackPlayback,
  disposePreparedMonitorTrackPlayback,
  prepareMonitorTrackPlayback,
} from "../../../src/features/simple/monitorTrackPlaybackPreparationRuntime";

describe("monitorTrackPlaybackPreparationRuntime", () => {
  const revokeUrl = vi.fn();

  afterEach(() => {
    disposePreparedMonitorTrackPlayback(revokeUrl);
    vi.clearAllMocks();
  });

  it("prepares and transfers a blob URL for synchronous monitor startup", async () => {
    const loadPlaybackUrl = vi.fn(async () => "blob:prepared-track");

    await expect(
      prepareMonitorTrackPlayback({
        path: "/managed/track.mp3",
        loadPlaybackUrl,
        revokeUrl,
      }),
    ).resolves.toBe(true);

    expect(loadPlaybackUrl).toHaveBeenCalledWith("/managed/track.mp3");
    expect(consumePreparedMonitorTrackPlayback("/other.mp3")).toBeNull();
    expect(consumePreparedMonitorTrackPlayback("/managed/track.mp3")).toEqual({
      path: "/managed/track.mp3",
      playbackUrl: "blob:prepared-track",
    });
  });

  it("revokes a stale result when a newer track preparation wins", async () => {
    let resolveFirst: ((url: string) => void) | null = null;
    const first = prepareMonitorTrackPlayback({
      path: "/managed/first.mp3",
      loadPlaybackUrl: () =>
        new Promise<string>((resolve) => {
          resolveFirst = resolve;
        }),
      revokeUrl,
    });
    const second = prepareMonitorTrackPlayback({
      path: "/managed/second.mp3",
      loadPlaybackUrl: async () => "blob:second",
      revokeUrl,
    });

    await expect(second).resolves.toBe(true);
    resolveFirst?.("blob:first");
    await expect(first).resolves.toBe(false);

    expect(revokeUrl).toHaveBeenCalledWith("blob:first");
    expect(consumePreparedMonitorTrackPlayback("/managed/second.mp3")?.playbackUrl).toBe(
      "blob:second",
    );
  });
});
