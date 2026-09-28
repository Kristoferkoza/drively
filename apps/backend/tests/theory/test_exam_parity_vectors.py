"""The exam rules the phone re-implements offline, pinned by vectors both sides read.

The phone's `examParity.test.ts` reads the same file, so a rule changed here fails there.
"""

import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from apps.theory.constants import (
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    EXAM_SESSION_BLUEPRINT,
    EXAM_TOTAL_SECONDS,
    MAX_SCORE,
    PASS_SCORE,
    SPECIALIST_TOTAL_SECONDS,
)
from apps.theory.services.exam_session_payloads import calculate_result
from apps.theory.services.question_selection import get_question_timing

VECTORS = json.loads(
    (Path(__file__).parent / "exam_parity_vectors.json").read_text(encoding="utf-8")
)


def test_the_rules_the_phone_downloads_match_the_vectors():
    assert VECTORS["rules"] == {
        "blueprint": [dict(entry) for entry in EXAM_SESSION_BLUEPRINT],
        "totalSeconds": EXAM_TOTAL_SECONDS,
        "basicReadSeconds": BASIC_READ_SECONDS,
        "basicAnswerSeconds": BASIC_ANSWER_SECONDS,
        "specialistTotalSeconds": SPECIALIST_TOTAL_SECONDS,
        "passScore": PASS_SCORE,
    }
    assert VECTORS["maxScore"] == MAX_SCORE


@pytest.mark.parametrize("scope", ["basic", "specialist"])
def test_a_question_lasts_as_long_as_the_vectors_say(scope):
    timing = get_question_timing(scope)

    assert timing.read_seconds + timing.answer_seconds == VECTORS["questionSeconds"][scope]


@pytest.mark.parametrize("scope", ["basic", "specialist"])
def test_the_accelerated_mode_drops_reading_and_keeps_the_total(scope):
    timing = get_question_timing(scope, accelerated=True)

    assert timing.read_seconds == VECTORS["acceleratedReadSeconds"][scope]
    assert timing.read_seconds + timing.answer_seconds == VECTORS["questionSeconds"][scope]


@pytest.mark.parametrize("case", VECTORS["results"], ids=lambda case: case["name"])
def test_the_result_matches_the_vectors(case):
    answers = [
        SimpleNamespace(awarded_points=points, is_correct=points > 0)
        for points in case["awardedPoints"]
    ]
    session = SimpleNamespace(
        answers=SimpleNamespace(all=lambda: answers),
        max_score=MAX_SCORE,
        pass_score=PASS_SCORE,
        total_questions=len(answers),
    )

    result = calculate_result(session)

    assert result["score"] == case["score"]
    assert result["passed"] is case["passed"]
    assert result["maxScore"] == VECTORS["maxScore"]
