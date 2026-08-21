#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
desktop_dir="$(cd "${script_dir}/.." && pwd)"
artifact_dir="${desktop_dir}/artifacts/wdio"
mkdir -p "${artifact_dir}/screenshots"

cd "${desktop_dir}"
npm run dev -- --host 127.0.0.1 >"${artifact_dir}/vite.log" 2>&1 &
vite_pid=$!

cleanup() {
  kill "${vite_pid}" 2>/dev/null || true
  wait "${vite_pid}" 2>/dev/null || true
}
trap cleanup EXIT

for _attempt in $(seq 1 40); do
  if curl --fail --silent http://127.0.0.1:1421 >/dev/null; then
    npm run e2e:renderer
    exit 0
  fi
  sleep 0.25
done

echo "Vite did not become ready; see ${artifact_dir}/vite.log" >&2
exit 1
