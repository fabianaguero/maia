from __future__ import annotations

from maia_analyzer.adaptive_stream import (
    WARMUP_WINDOWS,
    reset_adaptive_models,
    resolve_stream_profile,
    score_stream_window,
)
from maia_analyzer.repository import analyze_repository


def _metrics(*, lines: int = 20, errors: int = 0, warnings: int = 0) -> dict:
    return {
        "nonEmptyLineCount": lines,
        "levelCounts": {
            "info": max(0, lines - errors - warnings),
            "warn": warnings,
            "error": errors,
        },
        "anomalyCount": errors,
        "logCadenceBins": [0.2, 0.4, 0.3],
        "topComponents": [{"component": "api", "count": lines}],
    }


def setup_function() -> None:
    reset_adaptive_models()


def test_resolves_profiles_from_adapter_typology() -> None:
    assert resolve_stream_profile("file") == "runtime-log"
    assert resolve_stream_profile("process") == "process"
    assert resolve_stream_profile("sonarqube") == "static-analysis"


def test_builds_an_independent_baseline_per_session() -> None:
    result = None
    for _ in range(WARMUP_WINDOWS + 1):
        result = score_stream_window("session-a", "file", _metrics())

    assert result is not None
    assert result["baselineReady"] is True
    assert result["modelConfidence"] == 1.0

    fresh = score_stream_window("session-b", "file", _metrics())
    assert fresh["baselineReady"] is False
    assert fresh["modelConfidence"] < 1.0


def test_does_not_learn_critical_windows() -> None:
    critical = score_stream_window("session-a", "file", _metrics(lines=10, errors=8))

    assert critical["anomalyScore"] >= 0.75
    assert critical["learnedWindow"] is False
    assert critical["modelConfidence"] == 0.0


def test_uses_profile_specific_activity_weighting() -> None:
    runtime = score_stream_window("logs", "file", _metrics(lines=20, warnings=4))
    static = score_stream_window("code", "sonarqube", _metrics(lines=20, warnings=4))

    assert runtime["profile"] == "runtime-log"
    assert static["profile"] == "static-analysis"
    assert runtime["activityScore"] != static["activityScore"]


def test_live_repository_contract_exposes_session_adaptive_scores() -> None:
    asset, _warnings = analyze_repository(
        "file",
        "/virtual/sonarqube-stream.log",
        options={
            "logTailChunk": "INFO issue scan started\nWARN quality gate changed",
            "logTailLiveMode": True,
            "streamSessionId": "sonar-session",
            "streamAdapterKind": "sonarqube",
        },
    )

    signal = asset["metrics"]["adaptiveSignal"]
    assert signal["profile"] == "static-analysis"
    assert 0 <= signal["activityScore"] <= 1
    assert 0 <= signal["anomalyScore"] <= 1


def test_adaptive_outlier_becomes_a_navigable_marker(monkeypatch) -> None:
    monkeypatch.setattr(
        "maia_analyzer.repository.score_stream_window",
        lambda *_args: {
            "profile": "static-analysis",
            "activityScore": 0.8,
            "anomalyScore": 0.9,
            "modelScore": 0.84,
            "modelConfidence": 1.0,
            "baselineReady": True,
            "learnedWindow": False,
            "topContributors": ["volume"],
        },
    )

    asset, warnings = analyze_repository(
        "file",
        "/virtual/sonarqube-stream.log",
        options={
            "logTailChunk": "INFO scan completed with an unusual issue distribution",
            "logTailLiveMode": True,
            "streamSessionId": "sonar-session",
            "streamAdapterKind": "sonarqube",
        },
    )

    metrics = asset["metrics"]
    assert metrics["anomalyCount"] == 1
    assert metrics["anomalyMarkers"][0]["component"] == "adaptive:static-analysis"
    assert metrics["sonificationCues"][0]["accent"] == "anomaly"
    assert not any(warning.startswith("No anomaly keywords") for warning in warnings)
