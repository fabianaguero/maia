#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
python_bin="${MAIA_BUILD_PYTHON:-$repo_root/analyzer/.venv/bin/python}"
target_triple="${TAURI_ENV_TARGET_TRIPLE:-$(rustc -vV | awk '/^host:/ { print $2 }')}"
binary_dir="$repo_root/desktop/src-tauri/binaries"
work_dir="$repo_root/desktop/src-tauri/target/pyinstaller"
binary_name="maia-analyzer-$target_triple"
binary_path="$binary_dir/$binary_name"

if [[ ! -x "$python_bin" ]]; then
  python_bin="python3"
fi

if ! "$python_bin" -c "import PyInstaller" >/dev/null 2>&1; then
  echo "PyInstaller is required to create the standalone analyzer sidecar." >&2
  echo "Install it with: $python_bin -m pip install 'pyinstaller>=6.0,<7'" >&2
  exit 1
fi

if [[ -x "$binary_path" ]] &&
  ! find "$repo_root/analyzer/src" "$repo_root/scripts/release/analyzer_sidecar.py" \
    -type f -newer "$binary_path" -print -quit | grep -q .; then
  echo "Standalone analyzer is up to date: $binary_path"
  exit 0
fi

mkdir -p "$binary_dir" "$work_dir"

"$python_bin" -m PyInstaller \
  --noconfirm \
  --clean \
  --onefile \
  --name maia-analyzer \
  --paths "$repo_root/analyzer/src" \
  --collect-all maia_analyzer \
  --collect-submodules river \
  --hidden-import librosa \
  --hidden-import sklearn \
  --distpath "$work_dir/dist" \
  --workpath "$work_dir/build" \
  --specpath "$work_dir" \
  "$repo_root/scripts/release/analyzer_sidecar.py"

install -m 0755 "$work_dir/dist/maia-analyzer" "$binary_path"
echo "Standalone analyzer ready: $binary_path"
