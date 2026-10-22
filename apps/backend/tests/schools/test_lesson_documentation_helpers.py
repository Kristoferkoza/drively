import hashlib
from datetime import date, datetime
from decimal import Decimal
from types import SimpleNamespace

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import LessonOfficialEntryStatus
from apps.schools.serializers.lesson_documentation import LessonOfficialEntryUpdateSerializer
from apps.schools.services.lesson_documentation import (
    _build_signature_readiness_errors,
    _get_duration_minutes_from_times,
    _hash_old_value,
    _is_official_entry_frozen,
    _normalize_value_for_hash,
    _parse_amendment_value,
    get_lesson_entry_amendment_fields,
)

# Database-free tests of the lesson documentation helpers,
# legally critical logic: signatures, audit trail, amendments, the entry lock.


def _aware(year, month, day, hour, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.get_current_timezone())


# --- duration -----------------------------------------------------------


def test_duration_minutes_from_times_counts_full_minutes():
    starts = _aware(2026, 6, 29, 9, 0)
    ends = _aware(2026, 6, 29, 10, 30)

    assert _get_duration_minutes_from_times(starts, ends) == 90


def test_duration_minutes_from_times_is_at_least_one():
    moment = _aware(2026, 6, 29, 9, 0)

    assert _get_duration_minutes_from_times(moment, moment) == 1


# --- old value hash (audit trail integrity) -----------------------------


def test_normalize_value_for_hash_handles_none_dates_and_numbers():
    assert _normalize_value_for_hash(None) == ""
    assert _normalize_value_for_hash(date(2026, 6, 29)) == "2026-06-29"
    assert _normalize_value_for_hash(Decimal("2.50")) == "2.50"
    assert _normalize_value_for_hash(90) == "90"


def test_hash_old_value_is_deterministic_sha256():
    expected = hashlib.sha256(b"Temat").hexdigest()

    assert _hash_old_value("Temat") == expected
    # None normalizes to an empty string.
    assert _hash_old_value(None) == hashlib.sha256(b"").hexdigest()


# --- official entry freeze ----------------------------------------------


def _entry(**overrides):
    base = {
        "is_locked": False,
        "status": LessonOfficialEntryStatus.DRAFT,
        "instructor_signed_at": None,
        "student_signed_at": None,
    }
    base.update(overrides)
    return SimpleNamespace(**base)


def test_draft_entry_is_not_frozen():
    assert _is_official_entry_frozen(_entry()) is False


def test_entry_is_frozen_when_locked():
    assert _is_official_entry_frozen(_entry(is_locked=True)) is True


@pytest.mark.parametrize(
    "status",
    [LessonOfficialEntryStatus.SIGNED, LessonOfficialEntryStatus.LOCKED],
)
def test_entry_is_frozen_for_signed_or_locked_status(status):
    assert _is_official_entry_frozen(_entry(status=status)) is True


def test_entry_is_frozen_once_any_signature_recorded():
    signed_at = _aware(2026, 6, 29, 12, 0)

    assert _is_official_entry_frozen(_entry(instructor_signed_at=signed_at)) is True
    assert _is_official_entry_frozen(_entry(student_signed_at=signed_at)) is True


# --- signature readiness ------------------------------------------------


def _complete_signable_entry(**overrides):
    base = {
        "student_name_snapshot": "Jan Kowalski",
        "category_snapshot": "B",
        "vehicle_registration_snapshot": "WA12345",
        "instructor_name_snapshot": "Anna Nowak",
        "instructor_record_number_snapshot": "INS/1",
        "lesson_date": date(2026, 6, 29),
        "started_at": _aware(2026, 6, 29, 9, 0),
        "ended_at": _aware(2026, 6, 29, 10, 30),
        "duration_minutes": 90,
        "practice_units": Decimal("2.00"),
    }
    base.update(overrides)
    return SimpleNamespace(**base)


def test_complete_entry_has_no_signature_errors():
    assert _build_signature_readiness_errors(_complete_signable_entry()) == {}


def test_missing_required_field_is_reported():
    errors = _build_signature_readiness_errors(
        _complete_signable_entry(vehicle_registration_snapshot="")
    )

    assert "vehicleRegistrationSnapshot" in errors


def test_end_before_start_is_reported():
    errors = _build_signature_readiness_errors(
        _complete_signable_entry(
            started_at=_aware(2026, 6, 29, 11, 0),
            ended_at=_aware(2026, 6, 29, 10, 0),
        )
    )

    assert "endedAt" in errors


# --- amendment value parsing --------------------------------------------


def test_parse_amendment_lesson_date():
    assert _parse_amendment_value("lessonDate", "2026-06-29") == date(2026, 6, 29)


def test_parse_amendment_lesson_date_rejects_garbage():
    with pytest.raises(ValidationError):
        _parse_amendment_value("lessonDate", "29-06-2026")


def test_parse_amendment_datetime_makes_naive_value_aware():
    parsed = _parse_amendment_value("startedAt", "2026-06-29T09:00:00")

    assert timezone.is_aware(parsed)


def test_parse_amendment_duration_within_range():
    assert _parse_amendment_value("durationMinutes", "90") == 90


@pytest.mark.parametrize("field", ["durationMinutes", "practiceUnits", "kilometers"])
def test_parse_amendment_number_rejects_garbage(field):
    with pytest.raises(ValidationError):
        _parse_amendment_value(field, "abc")


def test_parse_amendment_practice_units_accepts_comma_decimal():
    assert _parse_amendment_value("practiceUnits", "2,5") == Decimal("2.5")


def test_parse_amendment_leaves_the_range_to_the_entry_validators():
    # The range is refused at approval by full_clean, covered in the API tests.
    assert _parse_amendment_value("durationMinutes", "601") == 601
    assert _parse_amendment_value("kilometers", "1001") == Decimal(1001)


def test_parse_amendment_text_field_is_trimmed():
    assert _parse_amendment_value("officialTopic", "  Zawracanie  ") == "Zawracanie"


# --- amendment field map ------------------------------------------------


def test_amendment_fields_expose_model_and_label_mapping():
    fields = get_lesson_entry_amendment_fields()

    assert fields["lessonDate"] == ("lesson_date", "Data lekcji")
    assert "durationMinutes" in fields


def test_every_amendment_field_but_status_is_a_field_of_the_direct_edit():
    # The correction validates its value with the direct edit's field of the same name.
    editable = LessonOfficialEntryUpdateSerializer().fields
    assert set(get_lesson_entry_amendment_fields()) - {"status"} <= set(editable)
