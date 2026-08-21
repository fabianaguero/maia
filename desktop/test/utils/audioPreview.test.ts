import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { convertFileSrcMock, isTauriMock, readAudioBytesMock } = vi.hoisted(() => ({
  convertFileSrcMock: vi.fn(),
  isTauriMock: vi.fn(),
  readAudioBytesMock: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({
  convertFileSrc: convertFileSrcMock,
  isTauri: isTauriMock,
}));

vi.mock("../../src/api/repositories", () => ({
  readAudioBytes: readAudioBytesMock,
}));

import {
  resolvePreviewAudioBlobUrl,
  resolvePreviewAudioUrl,
  revokePreviewAudioUrl,
} from "../../src/utils/audioPreview";

describe("audioPreview", () => {
  const fetchMock = vi.fn();
  const createObjectURLMock = vi.fn();
  const revokeObjectURLMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    URL.createObjectURL = createObjectURLMock;
    URL.revokeObjectURL = revokeObjectURLMock;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns remote preview URLs unchanged", async () => {
    await expect(resolvePreviewAudioUrl("https://cdn.example.com/preview.wav")).resolves.toBe(
      "https://cdn.example.com/preview.wav",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the local path directly outside Tauri", async () => {
    isTauriMock.mockReturnValue(false);

    await expect(resolvePreviewAudioUrl("/music/preview.wav")).resolves.toBe("/music/preview.wav");
    expect(convertFileSrcMock).not.toHaveBeenCalled();
  });

  it("uses the streaming asset URL inside Tauri", async () => {
    isTauriMock.mockReturnValue(true);
    convertFileSrcMock.mockReturnValue("http://asset.localhost/music/preview.wav");

    await expect(resolvePreviewAudioUrl("/music/preview.wav")).resolves.toBe(
      "http://asset.localhost/music/preview.wav",
    );
    expect(convertFileSrcMock).toHaveBeenCalledWith("/music/preview.wav");
    expect(readAudioBytesMock).not.toHaveBeenCalled();
  });

  it("creates an IPC-backed blob URL when the monitor requests prepared playback", async () => {
    readAudioBytesMock.mockResolvedValue("UklGRg==");
    createObjectURLMock.mockReturnValue("blob:prepared-monitor-track");

    await expect(resolvePreviewAudioBlobUrl("/music/preview.mp3")).resolves.toBe(
      "blob:prepared-monitor-track",
    );
    expect(readAudioBytesMock).toHaveBeenCalledWith("/music/preview.mp3");
    expect(convertFileSrcMock).not.toHaveBeenCalled();
  });

  it("falls back to the native byte reader when asset URL creation fails", async () => {
    isTauriMock.mockReturnValue(true);
    convertFileSrcMock.mockImplementation(() => {
      throw new Error("asset protocol unavailable");
    });
    readAudioBytesMock.mockResolvedValue("UklGRg==");
    createObjectURLMock.mockReturnValue("blob:preview-flac");

    await expect(resolvePreviewAudioUrl("/music/preview.flac")).resolves.toBe("blob:preview-flac");
    expect(readAudioBytesMock).toHaveBeenCalledWith("/music/preview.flac");
    expect(convertFileSrcMock).toHaveBeenCalledWith("/music/preview.flac");
  });

  it("maps preview extensions to the expected blob MIME type", async () => {
    isTauriMock.mockReturnValue(true);
    convertFileSrcMock.mockImplementation(() => {
      throw new Error("asset protocol unavailable");
    });
    readAudioBytesMock.mockResolvedValue("UklGRg==");
    createObjectURLMock.mockImplementation((blob: Blob) => `${blob.type}:preview`);

    await expect(resolvePreviewAudioUrl("/music/preview.ogg")).resolves.toBe("audio/ogg:preview");

    await expect(resolvePreviewAudioUrl("/music/preview.m4a")).resolves.toBe("audio/mp4:preview");

    await expect(resolvePreviewAudioUrl("/music/preview.aac")).resolves.toBe("audio/aac:preview");

    await expect(resolvePreviewAudioUrl("/music/preview.mp3")).resolves.toBe("audio/mpeg:preview");
  });

  it("revokes only blob preview URLs", () => {
    revokePreviewAudioUrl("blob:preview");
    revokePreviewAudioUrl("https://cdn.example.com/preview.wav");
    revokePreviewAudioUrl(null);

    expect(revokeObjectURLMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:preview");
  });
});
