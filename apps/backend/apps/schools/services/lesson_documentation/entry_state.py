from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ...models import LessonOfficialEntryStatus
from .extractors import _get_duration_minutes_from_times


def _is_official_entry_frozen(entry) -> bool:
    return bool(
        entry.is_locked
        or entry.status in {LessonOfficialEntryStatus.SIGNED, LessonOfficialEntryStatus.LOCKED}
        or entry.instructor_signed_at
        or entry.student_signed_at
    )


def _require_official_entry_editable(entry):
    if _is_official_entry_frozen(entry):
        raise ValidationError(
            "Podpisanego albo zablokowanego wpisu oficjalnego nie można edytować.",
            code="entry_locked",
        )


def _require_official_entry_not_locked(entry):
    if entry.is_locked:
        raise ValidationError(
            "Zablokowanego wpisu oficjalnego nie można podpisywać.", code="entry_locked"
        )


def can_record_student_signature(entry) -> bool:
    return (
        entry.instructor_signed_at is not None
        and not entry.is_locked
        and entry.student_signed_at is None
    )


def _require_instructor_signed_first(entry):
    if entry.instructor_signed_at is None:
        raise ValidationError(
            "Kursant podpisuje kartę jazdy dopiero po podpisie instruktora.",
            code="instructor_signature_required",
        )


def _build_signature_readiness_errors(entry):
    errors = {}
    required_fields = {
        "studentNameSnapshot": entry.student_name_snapshot,
        "categorySnapshot": entry.category_snapshot,
        "vehicleRegistrationSnapshot": entry.vehicle_registration_snapshot,
        "instructorNameSnapshot": entry.instructor_name_snapshot,
        "instructorRecordNumberSnapshot": entry.instructor_record_number_snapshot,
        "lessonDate": entry.lesson_date,
        "startedAt": entry.started_at,
        "endedAt": entry.ended_at,
        "durationMinutes": entry.duration_minutes,
        "practiceUnits": entry.practice_units,
    }
    for api_field, value in required_fields.items():
        if value in (None, ""):
            errors[api_field] = ["To pole jest wymagane przed podpisaniem wpisu."]
    if entry.started_at and entry.ended_at and entry.ended_at <= entry.started_at:
        errors["endedAt"] = ["Godzina zakończenia musi być późniejsza od rozpoczęcia."]
    return errors


def _require_official_entry_ready_to_sign(entry):
    errors = _build_signature_readiness_errors(entry)
    if errors:
        raise ValidationError({"officialEntry": errors}, code="official_entry_invalid")


def _update_entry_status_after_signature(entry, update_fields):
    if entry.instructor_signed_at and entry.student_signed_at:
        entry.status = LessonOfficialEntryStatus.SIGNED
        update_fields.add("status")
    elif entry.status == LessonOfficialEntryStatus.DRAFT:
        entry.status = LessonOfficialEntryStatus.COMPLETED
        update_fields.add("status")


def _record_entry_signature(entry, *, side, signature_method, signed_by):
    """Sign the ``side`` (``instructor`` or ``student``) of the entry; a side signed already only gets a missing method filled in."""
    signed_at_field, method_field = f"{side}_signed_at", f"{side}_signature_method"
    update_fields = {"updated_by"}
    if getattr(entry, signed_at_field) is None:
        setattr(entry, signed_at_field, timezone.now())
        setattr(entry, method_field, signature_method)
        update_fields.update({signed_at_field, method_field})
    elif not getattr(entry, method_field):
        setattr(entry, method_field, signature_method)
        update_fields.add(method_field)

    entry.updated_by = signed_by
    _update_entry_status_after_signature(entry, update_fields)
    entry.save(update_fields=[*update_fields, "updated_at"])


def _set_if_present(instance, data, source, target, update_fields):
    if source in data:
        setattr(instance, target, data[source])
        update_fields.add(target)


def _update_official_entry(entry, data, *, updated_by):
    _require_official_entry_editable(entry)
    update_fields = {"updated_by"}

    _set_if_present(entry, data, "lessonDate", "lesson_date", update_fields)
    _set_if_present(entry, data, "startedAt", "started_at", update_fields)
    _set_if_present(entry, data, "endedAt", "ended_at", update_fields)
    _set_if_present(entry, data, "durationMinutes", "duration_minutes", update_fields)
    _set_if_present(entry, data, "practiceUnits", "practice_units", update_fields)
    _set_if_present(entry, data, "kilometers", "kilometers", update_fields)
    _set_if_present(entry, data, "officialTopic", "official_topic", update_fields)
    _set_if_present(
        entry,
        data,
        "vehicleRegistrationSnapshot",
        "vehicle_registration_snapshot",
        update_fields,
    )
    _set_if_present(
        entry,
        data,
        "instructorRecordNumberSnapshot",
        "instructor_record_number_snapshot",
        update_fields,
    )

    # The day of the lesson is the local day it started, as completion and amendments set it;
    # an entry stored otherwise is left alone until one of the two is edited.
    if {"lesson_date", "started_at"} & update_fields and (
        timezone.localtime(entry.started_at).date() != entry.lesson_date
    ):
        raise ValidationError(
            {
                "officialEntry": {
                    "lessonDate": ["Data lekcji musi odpowiadać dniu rozpoczęcia jazdy."]
                }
            },
            code="lesson_date_mismatch",
        )

    if "durationMinutes" not in data and {"started_at", "ended_at"} & update_fields:
        entry.duration_minutes = _get_duration_minutes_from_times(entry.started_at, entry.ended_at)
        update_fields.add("duration_minutes")

    entry.updated_by = updated_by
    try:
        entry.full_clean()
    except DjangoValidationError as exc:
        raise ValidationError(exc.message_dict or exc.messages, code="model_validation") from exc
    entry.save(update_fields=[*update_fields, "updated_at"])
    return entry


def _update_teaching_note(note, data, *, updated_by):
    update_fields = {"updated_by"}

    _set_if_present(note, data, "visibility", "visibility", update_fields)
    _set_if_present(note, data, "programTopic", "program_topic", update_fields)
    _set_if_present(note, data, "routeSummary", "route_summary", update_fields)
    _set_if_present(note, data, "tasksPerformed", "tasks_performed", update_fields)
    _set_if_present(note, data, "mistakes", "mistakes", update_fields)
    _set_if_present(
        note,
        data,
        "instructorInterventions",
        "instructor_interventions",
        update_fields,
    )
    _set_if_present(note, data, "progressRating", "progress_rating", update_fields)
    _set_if_present(note, data, "nextLessonPlan", "next_lesson_plan", update_fields)
    _set_if_present(note, data, "privateNote", "private_note", update_fields)

    note.updated_by = updated_by
    try:
        note.full_clean()
    except DjangoValidationError as exc:
        raise ValidationError(exc.message_dict or exc.messages, code="model_validation") from exc
    note.save(update_fields=[*update_fields, "updated_at"])
    return note
