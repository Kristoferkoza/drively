"""DOC-002 slice 1/2: pure completeness validator for one enrollment's card.

No database access here; callers (card.py, wired in DOC-002 slice 2) load the
enrollment, its qualifying ``LessonOfficialEntry`` rows, any completed lessons
missing an official entry, and which entries have an open amendment.

Assumed severities (pending OSK confirmation, same "documented assumed
default" precedent as merged L26-DOC-01): everything is ``blocked`` except a
missing kilometers value, which is ``warning``. Known limitation:
``LicenseCategory`` has no ``requires_vehicle`` flag, so a blank vehicle
snapshot is always a gap, not a per-category exemption.
"""

from dataclasses import dataclass, field

from django.utils import timezone

DURATION_TOLERANCE_MINUTES = 1


class CompletenessStatus:
    READY = "ready"
    WARNING = "warning"
    BLOCKED = "blocked"


class IssueSeverity:
    BLOCKED = "blocked"
    WARNING = "warning"


@dataclass(frozen=True)
class CompletenessIssue:
    code: str
    severity: str
    record_type: str
    record_id: str
    message: str


@dataclass(frozen=True)
class CompletenessResult:
    status: str
    issues: list = field(default_factory=list)


def _issue(code, severity, record_type, record_id, message):
    return CompletenessIssue(code, severity, record_type, str(record_id), message)


def _entry_issue(code, severity, entry, message):
    return _issue(code, severity, "official_entry", entry.uuid, message)


def _expected_duration_minutes(started_at, ended_at):
    if not started_at or not ended_at:
        return None
    return max(1, int((ended_at - started_at).total_seconds() // 60))


_ENTRY_ISSUE_MESSAGES = {
    "MISSING_INSTRUCTOR_SIGNATURE": "Brak podpisu instruktora - podpisz wpis przed eksportem.",
    "MISSING_STUDENT_SIGNATURE": "Brak podpisu kursanta - uzupełnij podpis przed eksportem.",
    "MISSING_VEHICLE": "Brak pojazdu we wpisie - uzupełnij numer rejestracyjny.",
    "MISSING_INSTRUCTOR_RECORD_NUMBER": "Brak numeru ewidencyjnego instruktora we wpisie.",
    "PENDING_AMENDMENT": "Wpis ma otwartą korektę oczekującą na zatwierdzenie.",
    "MISSING_KILOMETERS": "Brak podanego przebiegu - uzupełnij liczbę kilometrów.",
}


def _entry_issues(entry, *, has_pending_amendment):
    checks = (
        (not entry.instructor_signed_at, "MISSING_INSTRUCTOR_SIGNATURE", IssueSeverity.BLOCKED),
        (not entry.student_signed_at, "MISSING_STUDENT_SIGNATURE", IssueSeverity.BLOCKED),
        (not entry.vehicle_registration_snapshot, "MISSING_VEHICLE", IssueSeverity.BLOCKED),
        (
            not entry.instructor_record_number_snapshot,
            "MISSING_INSTRUCTOR_RECORD_NUMBER",
            IssueSeverity.BLOCKED,
        ),
        (has_pending_amendment, "PENDING_AMENDMENT", IssueSeverity.BLOCKED),
        (entry.kilometers is None, "MISSING_KILOMETERS", IssueSeverity.WARNING),
    )
    issues = [
        _entry_issue(code, severity, entry, _ENTRY_ISSUE_MESSAGES[code])
        for condition, code, severity in checks
        if condition
    ]

    expected = _expected_duration_minutes(entry.started_at, entry.ended_at)
    duration_bad = (
        expected is not None and abs(expected - entry.duration_minutes) > DURATION_TOLERANCE_MINUTES
    )
    if duration_bad:
        issues.append(
            _entry_issue(
                "INCONSISTENT_DURATION",
                IssueSeverity.BLOCKED,
                entry,
                f"Niespójny czas trwania: zapisano {entry.duration_minutes} min, "
                f"a godziny wskazują {expected} min - popraw wpis.",
            )
        )
    return issues


def _lesson_without_entry_issue(lesson):
    started_at = getattr(lesson, "starts_at", None)
    local_date = timezone.localtime(started_at).date() if started_at else "nieznana data"
    return _issue(
        "LESSON_WITHOUT_OFFICIAL_ENTRY",
        IssueSeverity.BLOCKED,
        "lesson",
        lesson.uuid,
        f"Zakończona jazda z {local_date} nie ma wpisu oficjalnego - utwórz wpis przed eksportem.",
    )


def _school_header_issues(school):
    header_fields = [
        ("street", "ulica"),
        ("postal_code", "kod pocztowy"),
        ("registry_number", "numer w ewidencji szkół"),
        ("registry_authority", "organ prowadzący ewidencję"),
    ]
    missing = [label for name, label in header_fields if not getattr(school, name)]
    if not missing:
        return []
    message = (
        f"W nagłówku dokumentu szkoły {school.name} brakuje: {', '.join(missing)} - "
        "uzupełnij dane szkoły przed eksportem."
    )
    return [
        _issue("MISSING_SCHOOL_HEADER_DATA", IssueSeverity.BLOCKED, "school", school.uuid, message)
    ]


def _overall_status(issues):
    if any(issue.severity == IssueSeverity.BLOCKED for issue in issues):
        return CompletenessStatus.BLOCKED
    return CompletenessStatus.WARNING if issues else CompletenessStatus.READY


def evaluate_enrollment_documentation_completeness(
    *,
    enrollment,
    entries,
    lessons_missing_official_entry=(),
    entries_with_pending_amendment=frozenset(),
):
    """Evaluate export readiness for one enrollment's aggregated documentation.

    ``entries`` is the qualifying ``LessonOfficialEntry`` list. ``lessons_missing_official_entry``
    is completed ``DrivingLesson`` rows with no entry yet. ``entries_with_pending_amendment`` is
    the set of entry ``uuid`` values with a pending amendment. All caller-supplied; no queries.
    """

    entries = list(entries)
    lessons_missing_official_entry = list(lessons_missing_official_entry)

    issues = list(_school_header_issues(enrollment.school))
    issues.extend(_lesson_without_entry_issue(lesson) for lesson in lessons_missing_official_entry)
    for entry in entries:
        pending = entry.uuid in entries_with_pending_amendment
        issues.extend(_entry_issues(entry, has_pending_amendment=pending))

    if not entries and not lessons_missing_official_entry:
        issues.append(
            _issue(
                "NO_OFFICIAL_ENTRIES",
                IssueSeverity.BLOCKED,
                "enrollment",
                enrollment.uuid,
                "Brak jeszcze żadnych wpisów oficjalnych dla tego kursu - dokument nie może "
                "zostać oznaczony jako kompletny.",
            )
        )

    return CompletenessResult(status=_overall_status(issues), issues=issues)
