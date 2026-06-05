from __future__ import annotations

from collections.abc import Iterable

from apps.theory.importers.constants import (
    DRIVER_OBLIGATIONS_KEYWORDS,
    DRIVING_TECHNIQUE_KEYWORDS,
    FIRST_AID_KEYWORDS,
    RIGHT_OF_WAY_KEYWORDS,
    ROAD_SIGNS_AND_SIGNALS_KEYWORDS,
    SPEED_AND_DISTANCE_KEYWORDS,
    TRAFFIC_MANOEUVRES_KEYWORDS,
    VEHICLE_MAINTENANCE_KEYWORDS,
)
from apps.theory.importers.parsing import normalize_key
from apps.theory.models import QuestionCategory


def infer_question_category(text: str, option_labels: Iterable[str]) -> str:
    haystack = normalize_key(" ".join([text, *option_labels]))
    if any(keyword in haystack for keyword in FIRST_AID_KEYWORDS):
        return QuestionCategory.ACCIDENT_AND_FIRST_AID
    if any(keyword in haystack for keyword in VEHICLE_MAINTENANCE_KEYWORDS):
        return QuestionCategory.VEHICLE_MAINTENANCE
    if any(keyword in haystack for keyword in ROAD_SIGNS_AND_SIGNALS_KEYWORDS):
        return QuestionCategory.ROAD_SIGNS_AND_SIGNALS
    if any(keyword in haystack for keyword in RIGHT_OF_WAY_KEYWORDS):
        return QuestionCategory.RIGHT_OF_WAY
    if any(keyword in haystack for keyword in SPEED_AND_DISTANCE_KEYWORDS):
        return QuestionCategory.SPEED_AND_DISTANCE
    if any(keyword in haystack for keyword in TRAFFIC_MANOEUVRES_KEYWORDS):
        return QuestionCategory.TRAFFIC_MANOEUVRES
    if any(keyword in haystack for keyword in DRIVER_OBLIGATIONS_KEYWORDS):
        return QuestionCategory.DRIVER_OBLIGATIONS
    if any(keyword in haystack for keyword in DRIVING_TECHNIQUE_KEYWORDS):
        return QuestionCategory.DRIVING_TECHNIQUE
    return QuestionCategory.ROAD_RULES
