from __future__ import annotations

import argparse
import json
import math
import struct
import wave
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass(frozen=True)
class AudioCaptureMetrics:
    duration_seconds: float
    sample_rate_hz: int
    channels: int
    rms_dbfs: float
    loudest_window_rms_dbfs: float
    peak_dbfs: float
    silence_ratio: float
    clipped_ratio: float
    passed: bool


def amplitude_to_dbfs(amplitude: float) -> float:
    if amplitude <= 0 or not math.isfinite(amplitude):
        return -120.0
    return max(-120.0, 20 * math.log10(amplitude))


def calculate_loudest_window_rms(
    samples: tuple[int, ...], *, sample_rate: int, channels: int, window_seconds: float = 0.25
) -> float:
    samples_per_window = max(channels, int(sample_rate * channels * window_seconds))
    samples_per_window -= samples_per_window % channels
    loudest_rms = 0.0
    scale = 32768.0
    for start in range(0, len(samples), samples_per_window):
        window = samples[start : start + samples_per_window]
        if not window:
            continue
        squared_total = sum((sample / scale) ** 2 for sample in window)
        loudest_rms = max(loudest_rms, math.sqrt(squared_total / len(window)))
    return loudest_rms


def analyze_audio_capture(path: Path) -> AudioCaptureMetrics:
    with wave.open(str(path), "rb") as source:
        channels = source.getnchannels()
        sample_rate = source.getframerate()
        sample_width = source.getsampwidth()
        frame_count = source.getnframes()
        if sample_width != 2:
            raise ValueError(f"Expected 16-bit PCM WAV, received {sample_width * 8}-bit")
        raw = source.readframes(frame_count)

    sample_count = len(raw) // sample_width
    if sample_count == 0:
        samples: tuple[int, ...] = ()
    else:
        samples = struct.unpack(f"<{sample_count}h", raw)
    scale = 32768.0
    squared_total = sum((sample / scale) ** 2 for sample in samples)
    peak = max((abs(sample) / scale for sample in samples), default=0.0)
    silence_ratio = (
        sum(1 for sample in samples if abs(sample) <= 16) / sample_count if sample_count else 1.0
    )
    clipped_ratio = (
        sum(1 for sample in samples if abs(sample) >= 32760) / sample_count if sample_count else 0.0
    )
    rms = math.sqrt(squared_total / sample_count) if sample_count else 0.0
    loudest_window_rms = calculate_loudest_window_rms(
        samples, sample_rate=sample_rate, channels=channels
    )
    duration_seconds = frame_count / sample_rate if sample_rate else 0.0
    rms_dbfs = amplitude_to_dbfs(rms)
    loudest_window_rms_dbfs = amplitude_to_dbfs(loudest_window_rms)
    peak_dbfs = amplitude_to_dbfs(peak)
    passed = (
        duration_seconds >= 0.5
        and loudest_window_rms_dbfs >= -48.0
        and peak_dbfs < -0.05
        and silence_ratio < 0.995
        and clipped_ratio == 0
    )
    return AudioCaptureMetrics(
        duration_seconds=round(duration_seconds, 4),
        sample_rate_hz=sample_rate,
        channels=channels,
        rms_dbfs=round(rms_dbfs, 3),
        loudest_window_rms_dbfs=round(loudest_window_rms_dbfs, 3),
        peak_dbfs=round(peak_dbfs, 3),
        silence_ratio=round(silence_ratio, 6),
        clipped_ratio=round(clipped_ratio, 6),
        passed=passed,
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Validate a captured Maia audio output WAV.")
    parser.add_argument("capture", type=Path)
    parser.add_argument("--json-output", type=Path)
    return parser


def main() -> int:
    args = build_parser().parse_args()
    metrics = analyze_audio_capture(args.capture)
    payload = json.dumps(asdict(metrics), indent=2, sort_keys=True)
    print(payload)
    if args.json_output:
        args.json_output.parent.mkdir(parents=True, exist_ok=True)
        args.json_output.write_text(payload + "\n", encoding="utf-8")
    return 0 if metrics.passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
