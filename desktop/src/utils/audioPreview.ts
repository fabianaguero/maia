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
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  if (!isTauri()) {
    return path;
  }

  try {
    const base64 = await readAudioBytes(path);
    return decodeBase64ToBlobUrl(base64, inferAudioMimeType(path));
  } catch (error) {
    // Some installations cannot read paths outside the configured command scope.
    // Keep the asset protocol as a fallback, but do not use a HEAD response as
    // proof that WebKit can decode and stream the media body.
    console.warn("Native audio byte read failed; using the asset URL fallback", error);
    return convertFileSrc(path);
  }
}

export function revokePreviewAudioUrl(url: string | null): void {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}
