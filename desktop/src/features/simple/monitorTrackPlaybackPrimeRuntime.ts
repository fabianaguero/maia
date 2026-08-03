import {
  prepareBackgroundMonitorAudio,
  startMonitorAudioPlayback,
  stopMonitorAudio,
} from "./monitorTrackAudioRuntime";

interface PrimedMonitorAudio {
  audio: HTMLAudioElement;
  path: string;
  playbackUrl: string;
}

let primedMonitorAudio: PrimedMonitorAudio | null = null;

export function disposePrimedMonitorAudio(
  revokeUrl: (url: string | null | undefined) => void,
): void {
  if (!primedMonitorAudio) {
    return;
  }

  stopMonitorAudio(primedMonitorAudio.audio);
  revokeUrl(primedMonitorAudio.playbackUrl);
  primedMonitorAudio = null;
}

export function primeMonitorTrackPlayback(input: {
  path: string;
  playbackUrl: string;
  createAudio: () => HTMLAudioElement;
  revokeUrl: (url: string | null | undefined) => void;
  warn: (message: string, error: unknown) => void;
}): HTMLAudioElement {
  disposePrimedMonitorAudio(input.revokeUrl);

  const audio = input.createAudio();
  prepareBackgroundMonitorAudio(audio, input.playbackUrl, null, input.revokeUrl);
  primedMonitorAudio = {
    audio,
    path: input.path,
    playbackUrl: input.playbackUrl,
  };

  startMonitorAudioPlayback(audio, input.warn);

  return audio;
}

export function consumePrimedMonitorAudio(path: string): PrimedMonitorAudio | null {
  if (!primedMonitorAudio || primedMonitorAudio.path !== path) {
    return null;
  }

  const result = primedMonitorAudio;
  primedMonitorAudio = null;
  return result;
}
