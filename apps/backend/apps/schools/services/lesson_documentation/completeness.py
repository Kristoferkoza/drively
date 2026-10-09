"""A pure completeness validator for one enrollment's card, with no queries.

Everything is ``blocked`` except a missing kilometre value, an assumed default pending confirmation, and a blank vehicle is always a gap because no category declares whether it needs one.
"""

from dataclasses import dataclass, field

from django.utils import timezone

from ..lesson_practice_units import calculate_practice_units_from_time_range
from ..readiness.payload import format_hours_pl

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
    detail: str
    # The lesson a gap belongs to ("Jazda z 02.10.2026, 13:00"), so the control
    # page can group the gaps per lesson; empty for the school and the course.
    subject: str = ""

    @property
    def message(self):
        return f"{self.subject}: {self.detail}" if self.subject else self.detail


@dataclass(frozen=True)
class CompletenessResult:
    status: str
    issues: list = field(default_factory=list)


def _issue(code, severity, record_type, record_id, detail, subject=""):
    return CompletenessIssue(code, severity, record_type, str(record_id), detail, subject)


def _lesson_subject(started_at):
    if not started_at:
        return "Jazda bez zapisanego terminu"
    local = timezone.localtime(started_at)
    return f"Jazda z {local:%d.%m.%Y}, {local:%H:%M}"


def _entry_issue(code, severity, entry, detail):
    return _issue(
        code, severity, "official_entry", entry.uuid, detail, _lesson_subject(entry.started_at)
    )


def _expected_duration_minutes(started_at, ended_at):
    if not started_at or not ended_at:
        return None
    return max(1, int((ended_at - started_at).total_seconds() // 60))


_ENTRY_ISSUE_MESSAGES = {
    "MISSING_INSTRUCTOR_SIGNATURE": "brak podpisu instruktora. Podpisz wpis przed eksportem.",
    "MISSING_STUDENT_SIGNATURE": "brak podpisu kursanta. Uzupełnij podpis przed eksportem.",
    "MISSING_VEHICLE": "brak pojazdu we wpisie. Uzupełnij numer rejestracyjny.",
    "MISSING_INSTRUCTOR_RECORD_NUMBER": "brak numeru ewidencyjnego instruktora we wpisie.",
    "PENDING_AMENDMENT": "wpis ma otwartą korektę oczekującą na zatwierdzenie.",
    "MISSING_KILOMETERS": "brak podanego przebiegu. Uzupełnij liczbę kilometrów.",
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
    # Saved on purpose (a correction may diverge the counter from the record
    # book), but the official card cannot carry it unflagged: a typed "15" for
    # "1,5" passed silently before. Held against the hours, like the duration.
    expected_units = calculate_practice_units_from_time_range(entry.started_at, entry.ended_at)
    if entry.practice_units != expected_units:
        issues.append(
            _entry_issue(
                "INCONSISTENT_PRACTICE_UNITS",
                IssueSeverity.BLOCKED,
                entry,
                f"jednostki praktyczne ({format_hours_pl(entry.practice_units)} godz.) "
                f"nie zgadzają się z godzinami jazdy ({format_hours_pl(expected_units)} godz.). "
                "Popraw wpis.",
            )
        )
    if duration_bad:
        issues.append(
            _entry_issue(
                "INCONSISTENT_DURATION",
                IssueSeverity.BLOCKED,
                entry,
                f"niespójny czas trwania: zapisano {entry.duration_minutes} min, "
                f"a godziny wskazują {expected} min. Popraw wpis.",
            )
        )
    return issues


def _lesson_without_entry_issue(lesson):
    return _issue(
        "LESSON_WITHOUT_OFFICIAL_ENTRY",
        IssueSeverity.BLOCKED,
        "lesson",
        lesson.uuid,
        "zakończona jazda nie ma wpisu oficjalnego. Utwórz wpis przed eksportem.",
        _lesson_subject(getattr(lesson, "starts_at", None)),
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
        f"W nagłówku dokumentu szkoły {school.name} brakuje: {', '.join(missing)}. "
        "Uzupełnij dane szkoły przed eksportem."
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

    Everything is caller-supplied, so this runs no queries of its own.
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
                "Brak jeszcze żadnych wpisów oficjalnych dla tego kursu. Dokument nie może "
                "zostać oznaczony jako kompletny.",
            )
        )

    return CompletenessResult(status=_overall_status(issues), issues=issues)
