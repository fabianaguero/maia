#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
desktop_dir="$(cd "${script_dir}/.." && pwd)"
repo_dir="$(cd "${desktop_dir}/.." && pwd)"
artifact_dir="${desktop_dir}/artifacts/audio-e2e"
sink_name="maia_ci_audio_sink"
mkdir -p "${artifact_dir}"

previous_sink="$(pactl get-default-sink 2>/dev/null || true)"
module_id="$(pactl load-module module-null-sink sink_name="${sink_name}" rate=48000 channels=2)"

cleanup() {
  if [[ -n "${recorder_pid:-}" ]]; then
    kill "${recorder_pid}" 2>/dev/null || true
    wait "${recorder_pid}" 2>/dev/null || true
  fi
  if [[ -n "${previous_sink}" ]]; then
    pactl set-default-sink "${previous_sink}" 2>/dev/null || true
  fi
  pactl unload-module "${module_id}" 2>/dev/null || true
}
trap cleanup EXIT

pactl set-default-sink "${sink_name}"
parecord \
  --device="${sink_name}.monitor" \
  --file-format=wav \
  "${artifact_dir}/maia-output.wav" &
recorder_pid=$!

cd "${desktop_dir}"
npm run e2e:native -- --spec ./e2e/native/audio-output.e2e.ts
sleep 1
kill "${recorder_pid}" 2>/dev/null || true
wait "${recorder_pid}" 2>/dev/null || true
recorder_pid=""

python3 "${repo_dir}/scripts/verification/validate_audio_capture.py" \
  "${artifact_dir}/maia-output.wav" \
  --json-output "${artifact_dir}/metrics.json"
