from __future__ import annotations

import importlib.util
import math
import struct
import sys
import wave
from pathlib import Path


def load_validator():
    module_path = (
        Path(__file__).parents[2] / "scripts" / "verification" / "validate_audio_capture.py"
    )
    spec = importlib.util.spec_from_file_location("validate_audio_capture", module_path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def write_fixture(
    path: Path, *, amplitude: float, duration_seconds: float = 1, tone_start_seconds: float = 0
) -> None:
    sample_rate = 8_000
    samples = [
        int(
            (amplitude if index / sample_rate >= tone_start_seconds else 0)
            * 32767
            * math.sin(2 * math.pi * 440 * index / sample_rate)
        )
        for index in range(int(sample_rate * duration_seconds))
    ]
    with wave.open(str(path), "wb") as target:
        target.setnchannels(1)
        target.setsampwidth(2)
        target.setframerate(sample_rate)
        target.writeframes(struct.pack(f"<{len(samples)}h", *samples))


def test_audio_capture_validator_accepts_audible_headroom(tmp_path: Path) -> None:
    validator = load_validator()
    fixture = tmp_path / "healthy.wav"
    write_fixture(fixture, amplitude=0.2)
    metrics = validator.analyze_audio_capture(fixture)
    assert metrics.passed is True
    assert metrics.rms_dbfs > -20
    assert metrics.loudest_window_rms_dbfs > -20
    assert metrics.peak_dbfs < -0.05


def test_audio_capture_validator_accepts_a_short_signal_after_startup_silence(
    tmp_path: Path,
) -> None:
    validator = load_validator()
    fixture = tmp_path / "delayed-signal.wav"
    write_fixture(fixture, amplitude=0.08, duration_seconds=8, tone_start_seconds=7.5)
    metrics = validator.analyze_audio_capture(fixture)
    assert metrics.rms_dbfs < -30
    assert metrics.loudest_window_rms_dbfs > -30
    assert metrics.passed is True


def test_audio_capture_validator_rejects_silence(tmp_path: Path) -> None:
    validator = load_validator()
    fixture = tmp_path / "silent.wav"
    write_fixture(fixture, amplitude=0)
    metrics = validator.analyze_audio_capture(fixture)
    assert metrics.passed is False
    assert metrics.rms_dbfs == -120
    assert validator.amplitude_to_dbfs(float("nan")) == -120
