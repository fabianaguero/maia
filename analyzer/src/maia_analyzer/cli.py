from __future__ import annotations

import argparse
import json
import sys
from typing import Any

from .contracts import CONTRACT_VERSION, error_response
from .service import handle_request


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Maia analyzer JSON CLI")
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser("health", help="Emit an analyzer health response")
    subparsers.add_parser("analyze", help="Read a request from stdin and emit a response")
    subparsers.add_parser(
        "serve",
        help="Keep the analyzer alive and process one JSON request per input line",
    )

    stems_p = subparsers.add_parser(
        "export-stems",
        help="Write per-stem WAV files for a composition render_preview (JSON on stdin)",
    )
    stems_p.add_argument("--dest-dir", required=True, help="Output directory for stem WAV files")

    return parser


def main() -> int:
    args = build_parser().parse_args()

    if args.command == "health":
        response = handle_request(
            {
                "contractVersion": CONTRACT_VERSION,
                "requestId": "health-check",
                "action": "health",
                "payload": {},
            }
        )
        print(json.dumps(response))
        return 0

    if args.command == "export-stems":
        return _cmd_export_stems(args)

    if args.command == "serve":
        return _cmd_serve()

    raw = sys.stdin.read().strip()
    if not raw:
        print(
            json.dumps(
                error_response(
                    "stdin-missing",
                    "missing_stdin",
                    "No JSON request was provided on stdin.",
                )
            )
        )
        return 1

    try:
        request: Any = json.loads(raw)
    except json.JSONDecodeError as exc:
        print(
            json.dumps(
                error_response(
                    "stdin-invalid-json",
                    "invalid_json",
                    f"Invalid JSON on stdin: {exc.msg}.",
                )
            )
        )
        return 1

    response = handle_request(request)
    print(json.dumps(response))
    return 0 if response.get("status") == "ok" else 1


def _cmd_serve() -> int:
    """Process newline-delimited JSON while preserving in-memory session state."""
    for raw_line in sys.stdin:
        raw = raw_line.strip()
        if not raw:
            continue
        try:
            request: Any = json.loads(raw)
        except json.JSONDecodeError as exc:
            response = error_response(
                "stdin-invalid-json",
                "invalid_json",
                f"Invalid JSON on stdin: {exc.msg}.",
            )
        else:
            response = handle_request(request)
        print(json.dumps(response), flush=True)
    return 0


def _cmd_export_stems(args: Any) -> int:
    """Read a composition export-stems request from stdin and write per-stem WAVs."""
    print(
        json.dumps(
            {
                "status": "error",
                "error": "Timeline composition and stem export are disabled in this MVP.",
            }
        )
    )
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
