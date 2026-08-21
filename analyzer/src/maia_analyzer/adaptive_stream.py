from __future__ import annotations

from dataclasses import dataclass, field
from math import sqrt
from threading import Lock
from typing import Any

from river import anomaly

WARMUP_WINDOWS = 12
MAX_MODELS = 64


def _clamp01(value: float) -> float:
    return max(0.0, min(1.0, value))


def resolve_stream_profile(adapter_kind: str) -> str:
    if adapter_kind == "sonarqube":
        return "static-analysis"
    if adapter_kind == "process":
        return "process"
    return "runtime-log"


def _window_features(metrics: dict[str, Any], profile: str) -> dict[str, float]:
    line_count = max(0, int(metrics.get("nonEmptyLineCount", metrics.get("lineCount", 0))))
    raw_levels = metrics.get("levelCounts")
    levels: dict[str, Any] = raw_levels if isinstance(raw_levels, dict) else {}
    error_count = max(0, int(levels.get("error", 0)))
    warning_count = max(0, int(levels.get("warn", 0)))
    anomaly_count = max(0, int(metrics.get("anomalyCount", 0)))
    cadence = metrics.get("logCadenceBins")
    cadence_values = [float(value) for value in cadence] if isinstance(cadence, list) else []
    denominator = max(1, line_count)
    volume_scale = 80.0 if profile == "static-analysis" else 40.0

    return {
        "volume": _clamp01(line_count / volume_scale),
        "error_ratio": _clamp01(error_count / denominator),
        "warning_ratio": _clamp01(warning_count / denominator),
        "anomaly_ratio": _clamp01(anomaly_count / denominator),
        "cadence_peak": _clamp01(max(cadence_values, default=0.0)),
        "component_diversity": _clamp01(len(metrics.get("topComponents", [])) / 5),
    }


def _activity_score(features: dict[str, float], profile: str) -> float:
    severity = features["error_ratio"] * 0.7 + features["warning_ratio"] * 0.3
    if profile == "static-analysis":
        return _clamp01(
            features["volume"] * 0.32
            + severity * 0.26
            + features["anomaly_ratio"] * 0.3
            + features["component_diversity"] * 0.12
        )
    if profile == "process":
        return _clamp01(
            features["volume"] * 0.34
            + severity * 0.28
            + features["anomaly_ratio"] * 0.24
            + features["cadence_peak"] * 0.14
        )
    return _clamp01(
        features["volume"] * 0.3
        + severity * 0.3
        + features["anomaly_ratio"] * 0.25
        + features["cadence_peak"] * 0.15
    )


def _rule_anomaly_score(features: dict[str, float]) -> float:
    return _clamp01(
        features["error_ratio"] * 1.8
        + features["warning_ratio"] * 0.65
        + features["anomaly_ratio"] * 1.4
    )


@dataclass
class _RunningFeature:
    count: int = 0
    mean: float = 0.0
    m2: float = 0.0

    def update(self, value: float) -> None:
        self.count += 1
        delta = value - self.mean
        self.mean += delta / self.count
        self.m2 += delta * (value - self.mean)

    def deviation(self, value: float) -> float:
        if self.count < 3:
            return 0.0
        variance = self.m2 / max(1, self.count - 1)
        return abs(value - self.mean) / max(0.05, sqrt(variance))


@dataclass
class _AdaptiveModel:
    profile: str
    detector: Any = field(
        default_factory=lambda: anomaly.HalfSpaceTrees(
            n_trees=15,
            height=6,
            window_size=20,
            seed=42,
        )
    )
    learned_windows: int = 0
    feature_stats: dict[str, _RunningFeature] = field(default_factory=dict)

    def score(self, metrics: dict[str, Any]) -> dict[str, Any]:
        features = _window_features(metrics, self.profile)
        activity_score = _activity_score(features, self.profile)
        rule_score = _rule_anomaly_score(features)
        baseline_ready = self.learned_windows >= WARMUP_WINDOWS
        model_score = _clamp01(float(self.detector.score_one(features))) if baseline_ready else 0.0
        anomaly_score = max(rule_score, model_score * 0.86) if baseline_ready else rule_score
        contributors = sorted(
            (
                (name, tracker.deviation(features[name]))
                for name, tracker in self.feature_stats.items()
            ),
            key=lambda item: item[1],
            reverse=True,
        )

        # Do not normalize critical windows into the learned baseline.
        learned = rule_score < 0.75
        if learned:
            self.detector.learn_one(features)
            for name, value in features.items():
                self.feature_stats.setdefault(name, _RunningFeature()).update(value)
            self.learned_windows += 1

        return {
            "profile": self.profile,
            "activityScore": round(activity_score, 4),
            "anomalyScore": round(_clamp01(anomaly_score), 4),
            "modelScore": round(model_score, 4),
            "modelConfidence": round(min(1.0, self.learned_windows / WARMUP_WINDOWS), 4),
            "baselineReady": baseline_ready,
            "learnedWindow": learned,
            "topContributors": [name for name, score in contributors[:3] if score >= 1.0],
        }


_models: dict[str, _AdaptiveModel] = {}
_lock = Lock()


def score_stream_window(
    session_id: str,
    adapter_kind: str,
    metrics: dict[str, Any],
) -> dict[str, Any]:
    profile = resolve_stream_profile(adapter_kind)
    model_key = f"{session_id}:{adapter_kind}"
    with _lock:
        if model_key not in _models and len(_models) >= MAX_MODELS:
            _models.pop(next(iter(_models)))
        model = _models.setdefault(model_key, _AdaptiveModel(profile=profile))
        return model.score(metrics)


def discard_stream_model(session_id: str, adapter_kind: str) -> None:
    with _lock:
        _models.pop(f"{session_id}:{adapter_kind}", None)


def reset_adaptive_models() -> None:
    with _lock:
        _models.clear()
