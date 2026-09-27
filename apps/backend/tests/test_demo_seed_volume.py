"""The demo roster size is a knob that refuses nonsense; the resolver is unit-tested, and the
seeding layer reading it was verified by seeding `--students 400 --instructors 30`.
"""

import pytest

from apps.common.demo_seed.background.constants import (
    BACKGROUND_INSTRUCTOR_COUNT,
    BACKGROUND_INSTRUCTOR_COUNT_ENV,
    BACKGROUND_NAME_CAPACITY,
    BACKGROUND_STUDENT_COUNT,
    BACKGROUND_STUDENT_COUNT_ENV,
    MIN_BACKGROUND_STUDENTS,
    assert_background_roster_fits_names,
    background_instructor_count,
    background_student_count,
)


def test_a_roster_larger_than_the_name_pools_is_refused_up_front(monkeypatch):
    """The roster size is known before anything is written,
    so a name capacity overflow is refused before the transaction starts.
    """
    monkeypatch.setenv(BACKGROUND_STUDENT_COUNT_ENV, str(BACKGROUND_NAME_CAPACITY))

    with pytest.raises(ValueError, match="distinct names"):
        assert_background_roster_fits_names()


def test_the_default_roster_fits_the_name_pools():
    assert_background_roster_fits_names()


def test_without_the_variable_the_seeded_default_is_unchanged(monkeypatch):
    monkeypatch.delenv(BACKGROUND_STUDENT_COUNT_ENV, raising=False)
    monkeypatch.delenv(BACKGROUND_INSTRUCTOR_COUNT_ENV, raising=False)

    assert background_student_count() == BACKGROUND_STUDENT_COUNT
    assert background_instructor_count() == BACKGROUND_INSTRUCTOR_COUNT


def test_the_variable_raises_the_roster(monkeypatch):
    monkeypatch.setenv(BACKGROUND_STUDENT_COUNT_ENV, "400")
    monkeypatch.setenv(BACKGROUND_INSTRUCTOR_COUNT_ENV, "30")

    assert background_student_count() == 400
    assert background_instructor_count() == 30


def test_a_roster_below_the_floor_is_refused_rather_than_silently_shrunk(monkeypatch):
    """Personas sit at fixed indices, so a short roster would drop them unseen."""

    monkeypatch.setenv(BACKGROUND_STUDENT_COUNT_ENV, str(MIN_BACKGROUND_STUDENTS - 1))

    with pytest.raises(ValueError, match="below"):
        background_student_count()


def test_a_value_that_is_not_a_number_is_refused(monkeypatch):
    monkeypatch.setenv(BACKGROUND_STUDENT_COUNT_ENV, "duzo")

    with pytest.raises(ValueError, match="must be an integer"):
        background_student_count()
