interface PreparedMonitorTrackPlayback {
  path: string;
  playbackUrl: string;
}

let preparedPlayback: PreparedMonitorTrackPlayback | null = null;
let preparationGeneration = 0;

export function disposePreparedMonitorTrackPlayback(
  revokeUrl: (url: string | null | undefined) => void,
): void {
  preparationGeneration += 1;
  if (!preparedPlayback) {
    return;
  }

  revokeUrl(preparedPlayback.playbackUrl);
  preparedPlayback = null;
}

export async function prepareMonitorTrackPlayback(input: {
  path: string;
  loadPlaybackUrl: (path: string) => Promise<string>;
  revokeUrl: (url: string | null | undefined) => void;
}): Promise<boolean> {
  if (preparedPlayback?.path === input.path) {
    return true;
  }

  disposePreparedMonitorTrackPlayback(input.revokeUrl);
  const generation = preparationGeneration;
  const playbackUrl = await input.loadPlaybackUrl(input.path);

  if (generation !== preparationGeneration) {
    input.revokeUrl(playbackUrl);
    return false;
  }

  preparedPlayback = {
    path: input.path,
    playbackUrl,
  };
  return true;
}

export function consumePreparedMonitorTrackPlayback(
  path: string,
): PreparedMonitorTrackPlayback | null {
  if (!preparedPlayback || preparedPlayback.path !== path) {
    return null;
  }

  const result = preparedPlayback;
  preparedPlayback = null;
  return result;
}
