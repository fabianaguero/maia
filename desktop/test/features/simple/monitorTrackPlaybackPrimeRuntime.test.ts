import { afterEach, describe, expect, it, vi } from "vitest";

import {
  consumePrimedMonitorAudio,
  disposePrimedMonitorAudio,
  primeMonitorTrackPlayback,
} from "../../../src/features/simple/monitorTrackPlaybackPrimeRuntime";

function createAudio(): HTMLAudioElement {
  return {
    addEventListener: vi.fn(),
    currentSrc: "",
    currentTime: 0,
    defaultMuted: true,
    duration: Number.NaN,
    load: vi.fn(),
    loop: false,
    muted: true,
    pause: vi.fn(),
    paused: true,
    play: vi.fn(() => Promise.resolve()),
    playbackRate: 1,
    preload: "none",
    readyState: HTMLMediaElement.HAVE_NOTHING,
    src: "",
    volume: 0,
    crossOrigin: null,
  } as unknown as HTMLAudioElement;
}

describe("monitorTrackPlaybackPrimeRuntime", () => {
  const revokeUrl = vi.fn();

  afterEach(() => {
    disposePrimedMonitorAudio(revokeUrl);
    vi.clearAllMocks();
  });

  it("starts a selected track immediately and transfers it to the monitor deck", async () => {
    const audio = createAudio();
    const warn = vi.fn();

    const result = primeMonitorTrackPlayback({
      path: "/music/track.mp3",
      playbackUrl: "asset://localhost/%2Fmusic%2Ftrack.mp3",
      createAudio: () => audio,
      revokeUrl,
      warn,
    });

    await Promise.resolve();

    expect(result).toBe(audio);
    expect(audio.src).toBe("asset://localhost/%2Fmusic%2Ftrack.mp3");
    expect(audio.load).toHaveBeenCalledTimes(1);
    expect(audio.play).toHaveBeenCalledTimes(1);
    expect(audio.muted).toBe(false);
    expect(audio.volume).toBe(1);
    expect(warn).not.toHaveBeenCalled();

    expect(consumePrimedMonitorAudio("/music/other.mp3")).toBeNull();
    expect(consumePrimedMonitorAudio("/music/track.mp3")).toEqual({
      audio,
      path: "/music/track.mp3",
      playbackUrl: "asset://localhost/%2Fmusic%2Ftrack.mp3",
    });
  });

  it("stops and releases an earlier prime before replacing it", () => {
    const first = createAudio();
    const second = createAudio();

    primeMonitorTrackPlayback({
      path: "/music/first.mp3",
      playbackUrl: "blob:first",
      createAudio: () => first,
      revokeUrl,
      warn: vi.fn(),
    });
    primeMonitorTrackPlayback({
      path: "/music/second.mp3",
      playbackUrl: "blob:second",
      createAudio: () => second,
      revokeUrl,
      warn: vi.fn(),
    });

    expect(first.pause).toHaveBeenCalled();
    expect(revokeUrl).toHaveBeenCalledWith("blob:first");
    expect(consumePrimedMonitorAudio("/music/second.mp3")?.audio).toBe(second);
  });
});
