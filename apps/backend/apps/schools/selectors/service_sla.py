"""How long the school makes people wait, and how often it is too long (AN-006).

Slice 2/8 of `L26-AN-10`. Seven waits are named in the spec. **Six of them are
measurable from timestamps the product already writes, and one is not** - that is
reported as a metric with `isMeasurable: false` and a reason, rather than left out
of the payload or faked from the nearest available column. A report that silently
drops the question it could not answer teaches the reader that everything asked
was answered.

Three decisions worth stating.

**Open cases are counted, not skipped.** A median over *finished* cases only is
the most flattering number an SLA report can produce, because the slowest cases
are exactly the ones still open. So every metric also reports how many intervals
started inside the window and have not ended, and how many of those are already
past target. The median describes what was handled; `openOverdueCount` describes
who is still waiting, and that is the number somebody acts on today.

**The target is a product constant with a written reason.** AN-006 allows this
explicitly: per-school targets come once schools have history to set them from.
Until then a number nobody can justify is worse than a number with a sentence
attached, so each target below carries one.

**The percentile is nearest-rank**, computed in Python rather than with
`PERCENTILE_CONT`, because the fast test lane is SQLite. Nearest-rank always
returns an observed value, so p90 is a wait somebody actually had rather than an
interpolation between two of them, and it is defined for a single sample.
"""

from dataclasses import dataclass
from datetime import timedelta
from math import ceil
from statistics import median

from django.db.models import OuterRef, Subquery
from django.utils import timezone

from ..models import (
    CourseChatMessage,
    CourseDocument,
    CourseDocumentAttachment,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    LessonOfficialEntry,
)

# Ninety days, because an SLA answers "how are we doing lately". A lifetime
# average hides a school that got worse last month, which is the only thing this
# report exists to catch.
DEFAULT_WINDOW_DAYS = 90
MAX_WINDOW_DAYS = 365

HOUR = timedelta(hours=1)


@dataclass(frozen=True)
class SlaMetric:
    code: str
    label: str
    # Where the clock starts and stops, in the words the panel shows.
    start_label: str
    end_label: str
    target_hours: int | None
    reason: str


METRICS: tuple[SlaMetric, ...] = (
    SlaMetric(
        code="OFFICE_FIRST_RESPONSE",
        label="Zapis do pierwszej reakcji biura",
        start_label="zapis",
        end_label="pierwsza reakcja szkoły",
        target_hours=48,
        reason=(
            "Two days is the point at which a person who signed up and heard "
            "nothing starts looking at other schools."
        ),
    ),
    SlaMetric(
        code="INSTRUCTOR_ASSIGNMENT",
        label="Zapis do przypisania instruktora",
        start_label="zapis",
        end_label="przypisanie instruktora",
        target_hours=72,
        reason="Three working days is a full week for somebody who paid on Friday.",
    ),
    SlaMetric(
        code="FIRST_LESSON_AFTER_ASSIGNMENT",
        label="Przypisanie do pierwszej jazdy",
        start_label="przypisanie instruktora",
        end_label="pierwsza zrealizowana jazda",
        target_hours=14 * 24,
        reason=(
            "Two weeks covers an instructor's normal booking horizon. Past that "
            "the assignment exists on paper and the student is still waiting."
        ),
    ),
    SlaMetric(
        code="DOCUMENT_DECISION",
        label="Przesłanie dokumentu do decyzji szkoły",
        start_label="pierwszy załącznik",
        end_label="decyzja szkoły",
        target_hours=72,
        reason=(
            "A document sits between the student and their course, so the "
            "decision belongs in the same working week as the upload."
        ),
    ),
    SlaMetric(
        code="CHAT_REPLY",
        label="Wiadomość kursanta do odpowiedzi",
        start_label="wiadomość kursanta",
        end_label="odpowiedź szkoły",
        target_hours=24,
        reason="A question asked today expects an answer before tomorrow.",
    ),
    SlaMetric(
        code="LESSON_DOCUMENTATION",
        label="Koniec jazdy do zamknięcia dokumentacji",
        start_label="koniec jazdy",
        end_label="zamknięcie wpisu",
        target_hours=24,
        reason=(
            "The official entry describes what happened during the lesson; "
            "written a week later it is a reconstruction, not a record."
        ),
    ),
    SlaMetric(
        code="NEGATIVE_REVIEW_RESPONSE",
        label="Negatywna opinia do reakcji wewnętrznej",
        start_label="opinia",
        end_label="reakcja wewnętrzna",
        target_hours=None,
        reason=(
            "Not measurable. `SchoolReview` records no internal reaction of any "
            "kind, and its only time field is a `DateField`, so even the start "
            "of the interval is known to the day rather than to the hour. "
            "Measuring this needs a recorded reaction first, which is a product "
            "change and not an analytics one."
        ),
    ),
)

METRIC_CODES = tuple(metric.code for metric in METRICS)


def resolve_window_days(raw_value) -> int:
    try:
        days = int(raw_value)
    except (TypeError, ValueError):
        return DEFAULT_WINDOW_DAYS
    return max(1, min(days, MAX_WINDOW_DAYS))


def _hours_between(start, end) -> float:
    """Never negative: nobody waited a negative number of hours.

    Two events stamped in the same instant produce a few microseconds of
    inversion, and a school that recorded a decision before the upload it
    decided on produces more. Either way the honest reading is "no wait", and a
    negative value would not merely be wrong, it would drag the median down and
    report the school as faster than instant.
    """

    return max(0.0, (end - start) / HOUR)


def percentile_nearest_rank(values: list[float], share: float) -> float:
    """The smallest observed value at or above `share` of the sorted sample.

    Nearest-rank rather than interpolation: p90 should be a wait somebody
    actually had. It is also defined for a single observation, which matters
    here because a small school can easily have one document decision in a
    quarter.
    """

    ordered = sorted(values)
    rank = max(1, ceil(share * len(ordered)))
    return ordered[rank - 1]


def _summarize(metric: SlaMetric, intervals: list[tuple], now) -> dict:
    """One metric's numbers from its (start, end-or-None) pairs."""

    done = [_hours_between(start, end) for start, end in intervals if end is not None]
    open_waits = [_hours_between(start, now) for start, end in intervals if end is None]
    target = metric.target_hours

    return {
        "metric": metric.code,
        "label": metric.label,
        "startLabel": metric.start_label,
        "endLabel": metric.end_label,
        "isMeasurable": True,
        "targetHours": target,
        "closedCount": len(done),
        # None rather than zero: an empty stage and an instant one are different
        # answers, and only one of them is good news.
        "medianHours": round(median(done), 1) if done else None,
        "p90Hours": round(percentile_nearest_rank(done, 0.9), 1) if done else None,
        "overTargetCount": (
            sum(1 for hours in done if hours > target) if target is not None else 0
        ),
        # The half a finished-cases-only median would hide: the slowest cases are
        # the ones still running.
        "openCount": len(open_waits),
        "openOverdueCount": (
            sum(1 for hours in open_waits if hours > target) if target is not None else 0
        ),
    }


def _unmeasurable(metric: SlaMetric) -> dict:
    return {
        "metric": metric.code,
        "label": metric.label,
        "startLabel": metric.start_label,
        "endLabel": metric.end_label,
        "isMeasurable": False,
        "targetHours": None,
        "closedCount": 0,
        "medianHours": None,
        "p90Hours": None,
        "overTargetCount": 0,
        "openCount": 0,
        "openOverdueCount": 0,
    }


def _chat_intervals(school, since) -> tuple[list[tuple], dict]:
    """Both chat-derived metrics from one pass over the thread.

    Returns the student-question-to-reply intervals, and the first school message
    per enrollment (which is half of the first-response metric below).

    A "school message" is any message in the thread whose sender is not the
    student. The thread has exactly two sides, so this does not need a role
    lookup, and it stays correct when the office and the instructor both write.
    """

    rows = (
        CourseChatMessage.objects.filter(
            enrollment__school=school,
            created_at__gte=since,
        )
        .order_by("enrollment_id", "created_at", "id")
        .values_list("enrollment_id", "sender_id", "created_at", "enrollment__user_id")
    )

    first_school_message: dict[int, object] = {}
    replies: list[tuple] = []
    # The oldest student message in the current unanswered run, per enrollment.
    awaiting: dict[int, object] = {}

    for enrollment_id, sender_id, created_at, student_id in rows:
        is_student = sender_id == student_id
        if is_student:
            # Only the first message of a run counts: three messages in a row
            # are one question asked three times, not three unanswered questions.
            awaiting.setdefault(enrollment_id, created_at)
            continue

        first_school_message.setdefault(enrollment_id, created_at)
        asked_at = awaiting.pop(enrollment_id, None)
        if asked_at is not None:
            replies.append((asked_at, created_at))

    # Whatever is still in `awaiting` was asked and never answered. Those are the
    # cases worth seeing, so they go in as open intervals rather than vanishing.
    replies.extend((asked_at, None) for asked_at in awaiting.values())
    return replies, first_school_message


def _office_first_response(school, since, first_school_message) -> list[tuple]:
    """The first thing the school did that the student could notice.

    Two sources, because either one is a real answer to "did anybody react":
    the instructor assignment, and the first message from the school in the
    course thread. The earlier of the two wins.
    """

    rows = CourseEnrollment.objects.filter(
        school=school,
        created_at__gte=since,
    ).values_list("id", "created_at", "assigned_instructor_at")

    intervals = []
    for enrollment_id, created_at, assigned_at in rows:
        candidates = [
            value
            for value in (assigned_at, first_school_message.get(enrollment_id))
            if value is not None
        ]
        intervals.append((created_at, min(candidates) if candidates else None))
    return intervals


def _instructor_assignment(school, since) -> list[tuple]:
    return list(
        CourseEnrollment.objects.filter(
            school=school,
            created_at__gte=since,
        ).values_list("created_at", "assigned_instructor_at")
    )


def _first_lesson_after_assignment(school, since) -> list[tuple]:
    """The first lesson driven **after** the assignment, not the first ever.

    An instructor can be changed mid-course, and `assigned_instructor_at` then
    describes the new assignment while the earliest completed lesson describes
    the old one. Taking the earliest lesson overall reported a negative wait for
    every reassigned student and pulled the median below zero on real data.
    Requiring the lesson to follow the assignment also gives the right answer
    operationally: a student reassigned yesterday is waiting for their first
    lesson with the new instructor, and shows up as an open case.
    """

    first_lesson = (
        DrivingLesson.objects.filter(
            enrollment=OuterRef("pk"),
            status=DrivingLessonStatus.COMPLETED,
            starts_at__gte=OuterRef("assigned_instructor_at"),
        )
        .order_by("starts_at")
        .values("starts_at")[:1]
    )
    return list(
        CourseEnrollment.objects.filter(
            school=school,
            assigned_instructor_at__gte=since,
        )
        .annotate(first_lesson_at=Subquery(first_lesson))
        .values_list("assigned_instructor_at", "first_lesson_at")
    )


def _document_decision(school, since) -> list[tuple]:
    """Upload to decision, where the upload is the first attachment.

    `CourseDocument.created_at` is when the checklist row appeared, which for
    most documents is the moment the course started and nobody had uploaded
    anything. Measuring from there would report the student's own delay as the
    school's response time.
    """

    first_attachment = (
        CourseDocumentAttachment.objects.filter(document=OuterRef("pk"))
        .order_by("created_at")
        .values("created_at")[:1]
    )
    return list(
        CourseDocument.objects.filter(enrollment__school=school)
        .annotate(uploaded_at=Subquery(first_attachment))
        .filter(uploaded_at__gte=since)
        .values_list("uploaded_at", "verified_at")
    )


def _lesson_documentation(school, since) -> list[tuple]:
    return list(
        LessonOfficialEntry.objects.filter(
            school=school,
            ended_at__gte=since,
        ).values_list("ended_at", "locked_at")
    )


def build_school_sla(school, *, window_days=DEFAULT_WINDOW_DAYS, now=None) -> dict:
    now = now or timezone.now()
    since = now - timedelta(days=window_days)

    replies, first_school_message = _chat_intervals(school, since)

    intervals_by_code = {
        "OFFICE_FIRST_RESPONSE": _office_first_response(school, since, first_school_message),
        "INSTRUCTOR_ASSIGNMENT": _instructor_assignment(school, since),
        "FIRST_LESSON_AFTER_ASSIGNMENT": _first_lesson_after_assignment(school, since),
        "DOCUMENT_DECISION": _document_decision(school, since),
        "CHAT_REPLY": replies,
        "LESSON_DOCUMENTATION": _lesson_documentation(school, since),
    }

    metrics = [
        (
            _summarize(metric, intervals_by_code[metric.code], now)
            if metric.code in intervals_by_code
            else _unmeasurable(metric)
        )
        for metric in METRICS
    ]

    return {
        "windowDays": window_days,
        "metrics": metrics,
        "isMeasured": any(item["closedCount"] or item["openCount"] for item in metrics),
    }
