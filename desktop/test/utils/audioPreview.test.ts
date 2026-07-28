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

import { resolvePreviewAudioUrl, revokePreviewAudioUrl } from "../../src/utils/audioPreview";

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

  it("uses a blob URL backed by the native byte reader inside Tauri", async () => {
    isTauriMock.mockReturnValue(true);
    readAudioBytesMock.mockResolvedValue("UklGRg==");
    createObjectURLMock.mockReturnValue("blob:preview-wav");

    await expect(resolvePreviewAudioUrl("/music/preview.wav")).resolves.toBe("blob:preview-wav");
    expect(readAudioBytesMock).toHaveBeenCalledWith("/music/preview.wav");
    expect(convertFileSrcMock).not.toHaveBeenCalled();
  });

  it("falls back to the asset URL when the native byte reader fails", async () => {
    isTauriMock.mockReturnValue(true);
    convertFileSrcMock.mockReturnValue("asset://preview.flac");
    readAudioBytesMock.mockRejectedValue(new Error("path outside command scope"));

    await expect(resolvePreviewAudioUrl("/music/preview.flac")).resolves.toBe(
      "asset://preview.flac",
    );
    expect(readAudioBytesMock).toHaveBeenCalledWith("/music/preview.flac");
    expect(convertFileSrcMock).toHaveBeenCalledWith("/music/preview.flac");
  });

  it("maps preview extensions to the expected blob MIME type", async () => {
    isTauriMock.mockReturnValue(true);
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
