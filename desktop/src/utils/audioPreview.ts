import { convertFileSrc, isTauri } from "@tauri-apps/api/core";

import { readAudioBytes } from "../api/repositories";

function inferAudioMimeType(path: string): string {
  const lowerPath = path.toLowerCase();

  if (lowerPath.endsWith(".wav")) return "audio/wav";
  if (lowerPath.endsWith(".flac")) return "audio/flac";
  if (lowerPath.endsWith(".ogg")) return "audio/ogg";
  if (lowerPath.endsWith(".m4a")) return "audio/mp4";
  if (lowerPath.endsWith(".aac")) return "audio/aac";

  return "audio/mpeg";
}

function decodeBase64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

export async function resolvePreviewAudioUrl(path: string): Promise<string> {
  const immediateUrl = resolveImmediatePreviewAudioUrl(path);
  if (immediateUrl) {
    return immediateUrl;
  }

  const base64 = await readAudioBytes(path);
  return decodeBase64ToBlobUrl(base64, inferAudioMimeType(path));
}

export async function resolvePreviewAudioBlobUrl(path: string): Promise<string> {
  const base64 = await readAudioBytes(path);
  return decodeBase64ToBlobUrl(base64, inferAudioMimeType(path));
}

export function resolveImmediatePreviewAudioUrl(path: string): string | null {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  if (!isTauri()) {
    return path;
  }

  try {
    // Let the native asset protocol stream local tracks. Reading a full song
    // through IPC first duplicates it as base64, decoded bytes and a Blob in
    // the WebView, which can stall or terminate the renderer on larger files.
    return convertFileSrc(path);
  } catch (error) {
    console.warn("Native asset URL creation failed; deferring to the audio byte fallback", error);
    return null;
  }
}

export function revokePreviewAudioUrl(url: string | null | undefined): void {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}
