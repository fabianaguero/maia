# Audio release acceptance

Automated checks cover renderer behavior, DSP invariants, native startup, and captured system
output. A short perceptual pass remains required because objective metrics cannot determine whether
an alert is musically pleasant or fatiguing.

## Automated acceptance

Run these commands from the repository root:

```bash
make quality-pre-push
make test-e2e-renderer
make test-e2e-native
make test-audio-e2e
```

The native binary must be built with the test-only WebDriver feature before running native checks:

```bash
cd desktop
npm run tauri -- build --debug --no-bundle --features wdio
```

`make test-audio-e2e` creates a temporary PipeWire/PulseAudio sink, captures the application output,
validates it, and restores the previous default sink. It accepts the capture only when it contains
audible energy, remains below clipping, and is not effectively silent. Evidence is written below
`desktop/artifacts/audio-e2e/`; renderer and native screenshots/logs go below
`desktop/artifacts/wdio/`. Both directories are ignored by Git.

The normal quality workflow runs the deterministic renderer check on every change. The
`Native Audio E2E` workflow runs the Tauri/WebKitGTK and PipeWire capture path nightly and can also
be started manually.

## In-app watchdog

During passive monitoring, open **Audio health** in the footer. The panel independently reports:

- Web Audio context state;
- real track-clock progress and missing-file state;
- coherence between the connection label and visible log data;
- deterministic DSP render, anomaly-only mutation, recovery correlation, and headroom.

The diagnostic emits a short three-note signature after a user click. This proves that browser audio
is unlocked; the offline checks then determine whether the processing chain changes only the anomaly
window and returns to the clean reference afterward.

## Five-minute listening matrix

Use one owned WAV reference and one MP3 reference. Keep the system output at a safe level.

- Start passive monitoring: the track begins, advances, and no black screen appears.
- Clean stream for 30 seconds: the track remains audibly unchanged and no anomaly cue fires.
- Single warning: one restrained cue appears, the bed remains intelligible, and it recovers cleanly.
- Critical burst: the mutation is obvious but does not clip or fully erase the track.
- Recovery: after the last anomaly the clean bed returns without a stuck filter or reduced volume.
- Idle stream: the UI says it is waiting for new data, while the clean track continues.
- Stop and restart: there is one track instance, no doubled playback, and no leaked cue voices.
- Missing track: Maia reports the unavailable file instead of presenting a healthy audio state.

Attach the captured WAV, `metrics.json`, and WebdriverIO failure screenshot to any release issue that
fails this matrix.
