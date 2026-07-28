# Desktop distribution

Maia release packages include the React frontend, the Tauri native runtime, and a frozen
`maia-analyzer` sidecar. End users do not need the source repository, Node.js, Rust, Python, or a
virtual environment.

## Linux release build

Install the build dependencies once:

```bash
python3 -m venv analyzer/.venv
analyzer/.venv/bin/python -m pip install -r analyzer/requirements-release.txt
cd desktop
npm ci
```

Create the distributable packages:

```bash
cd desktop
npm run bundle:linux
```

The installer is written under:

- `desktop/src-tauri/target/release/bundle/deb/`

The `.deb` is appropriate for Debian and Ubuntu systems and contains both the desktop executable
and the standalone analyzer.

Inspect the package and generate its release checksum:

```bash
dpkg-deb --info desktop/src-tauri/target/release/bundle/deb/Maia_0.1.0_amd64.deb
dpkg-deb --contents desktop/src-tauri/target/release/bundle/deb/Maia_0.1.0_amd64.deb
sha256sum desktop/src-tauri/target/release/bundle/deb/Maia_0.1.0_amd64.deb
```

The package must contain both `/usr/bin/maia-desktop` and `/usr/bin/maia-analyzer`. Extracting the
package into a temporary directory and running `maia-analyzer health` is a useful pre-installation
smoke test.

## Release verification

Before publishing, test the package on a machine or VM that does not contain the Maia repository.
Verify track import and playback, file and directory log monitoring, anomaly-to-tail navigation,
session persistence, and application restart.

Linux packages produced locally are unsigned. Public macOS and Windows releases must be built on
their corresponding operating systems and should be code-signed before distribution; they cannot
be produced as trustworthy native installers by cross-compiling this Linux build.

## Local v0.1.0 verification

The July 28, 2026 local release candidate produced:

- artifact: `Maia_0.1.0_amd64.deb`
- size: 149,502,850 bytes
- SHA-256: `2ecf99db331be155cb792d3327769ebcea9a134c9c29d163e4196fc7b4892785`
- packaged analyzer health status: `ok`

Regenerate the checksum for every new build. The value above identifies only that local candidate
and must not be reused after any source or dependency change.
