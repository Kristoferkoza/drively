"""Where every course is standing right now, and for how long.

The funnel follows a cohort forward: of the people who enrolled, how many drove
and how many sat the exam. This is the other question, the one asked on a Monday
morning: **of the courses running today, where is each one stuck, and which have
been stuck too long.**

Four decisions, because each is somewhere this could quietly go wrong.

**The stage is derived, never stored.** The same ruling the funnel takes: a
parallel table of stage events would be written by the code paths that already
write the enrolment, the payment and the lesson, and the only thing it could add
is the ability to disagree with them. Every stage below is a condition over rows
the product already keeps.

**One definition, used by the report and by the drill-down.** The spec asks that
clicking a stage opens the matching student list. A count of 7 that opens a list
of 5 is worse than no link at all, and that is exactly what happens when the
report classifies in one place and the list filters in another. So the
classification is a single `CASE` expression annotated onto the queryset:
`build_student_pipeline` groups by it, `apply_pipeline_stage_filter` filters on
it, and a test asserts the two agree stage by stage.

**Stages are ordered and the first match wins**, so every course lands in exactly
one. The evaluation order is not the display order: a suspended course is
suspended whatever else is true of it, and a course that failed the state exam is
reported there rather than back among the practising, because that is the stage
the office acts on. `STAGE_DISPLAY_ORDER` puts them back into the order a person
reads the journey in.

**Time on stage means time since entering it**, and every stage names the field
its clock starts from (`entry_field` below, and the data dictionary in
`docs/development/analytics-metrics-data-dictionary.md`). Where a course carries
no such stamp - a suspension that never closed the course - it counts toward the
stage but not toward its median, because a median is worth less than the
confidence that it measures what its label says.

**What this deliberately does not report** is the spec's "przejscie do nastepnego
etapu". A snapshot cannot state a transition rate without the event history this
module just declined to keep, and the cohort conversion that *can* be stated is
already delivered by the funnel. Reporting it twice from weaker data would give
the panel two numbers with one name.
"""

from dataclasses import dataclass
from datetime import date
from functools import partial
from statistics import median

from django.db.models import (
    Case,
    DateTimeField,
    Exists,
    F,
    OuterRef,
    Q,
    Subquery,
    Value,
    When,
)
from django.utils import timezone

from ..date_windows import month_window_start
from ..models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    DrivingLesson,
    DrivingLessonStatus,
)
from .analytics_scope import visible_enrollments

# Closed courses are reported for a year back. Live ones are reported however old
# they are: a course nobody touched in fourteen months is precisely the row this
# panel exists to surface, and a window would hide it.
WINDOW_MONTHS = 12

STAGE_ANNOTATION = "pipeline_stage"
UNKNOWN_STAGE = "UNKNOWN"


@dataclass(frozen=True)
class PipelineStage:
    code: str
    label: str
    condition: Q
    # The field whose value marks the moment this course entered this stage.
    entry_field: str | None
    # How long a course may sit here before the office should look at it. A
    # product constant with a written justification, which is what the spec asks
    # for until schools have enough history to set their own. `None` means the
    # stage is terminal and nothing about it is late.
    overdue_days: int | None


# Evaluation order. First match wins, so a condition only has to be true of the
# courses that reached it, not exclusive of every other stage.
STAGES: tuple[PipelineStage, ...] = (
    PipelineStage(
        code="SUSPENDED_OR_CANCELLED",
        label="Zawieszony lub anulowany",
        condition=Q(status=CourseEnrollmentStatus.SUSPENDED)
        | Q(closure_reason=CourseClosureReason.INTERRUPTED),
        entry_field="closed_at",
        overdue_days=None,
    ),
    PipelineStage(
        code="FINISHED",
        label="Zakończony",
        condition=Q(status=CourseEnrollmentStatus.INACTIVE)
        | Q(closure_reason=CourseClosureReason.COMPLETED),
        entry_field="closed_at",
        overdue_days=None,
    ),
    # Before the practice stages on purpose: a failed state exam sends a student
    # back behind the wheel, so they would otherwise reappear as ordinary
    # practice and the office would lose the one group it has to call.
    PipelineStage(
        code="AFTER_FAILED_EXAM",
        label="Po niezdanym egzaminie",
        condition=Q(has_failed_state_exam=True, has_passed_state_exam=False),
        entry_field="failed_exam_at",
        overdue_days=30,
    ),
    PipelineStage(
        code="NEW",
        label="Nowy zapis",
        condition=Q(payment__isnull=True),
        entry_field="created_at",
        # Three days without the office reaching a new sign-up is the point at
        # which people go and enrol somewhere else.
        overdue_days=3,
    ),
    PipelineStage(
        code="PAYMENT",
        label="Płatność",
        condition=Q(payment__paid_at__isnull=True),
        entry_field="created_at",
        overdue_days=7,
    ),
    PipelineStage(
        code="FORMALITIES",
        label="Formalności",
        # The two the law actually blocks driving on: the PKK profile and the
        # medical certificate. The rest of the checklist can run in parallel.
        condition=Q(requirement_status__isnull=True)
        | Q(requirement_status__pkk_completed=False)
        | Q(requirement_status__medical_certificate_completed=False),
        entry_field="paid_at",
        overdue_days=14,
    ),
    PipelineStage(
        code="AWAITING_INSTRUCTOR",
        label="Oczekiwanie na instruktora",
        condition=Q(assigned_instructor__isnull=True, instructor_name=""),
        entry_field="paid_at",
        overdue_days=7,
    ),
    PipelineStage(
        code="AWAITING_FIRST_LESSON",
        label="Oczekiwanie na pierwszą jazdę",
        condition=Q(practice_done__lte=0),
        entry_field="assigned_instructor_at",
        overdue_days=14,
    ),
    PipelineStage(
        code="EXAM_READY",
        label="Gotowy do egzaminu",
        condition=Q(practice_done__gte=F("practice_required")),
        # The lesson that completed the required hours is the moment this stage
        # began.
        entry_field="last_lesson_at",
        overdue_days=30,
    ),
    PipelineStage(
        code="ACTIVE_PRACTICE",
        label="Aktywna praktyka",
        # Everything a live course can still be once the stages above are ruled
        # out. Written as an always-true condition rather than left to a CASE
        # default so that no row can fall out of the pipeline unclassified.
        condition=Q(pk__isnull=False),
        entry_field="first_lesson_at",
        # Four months of driving is a long B course. Past that the question is
        # whether it will finish at all.
        overdue_days=120,
    ),
)

# The order a person reads the journey in, which is not the order the conditions
# have to be evaluated in.
STAGE_DISPLAY_ORDER: tuple[str, ...] = (
    "NEW",
    "PAYMENT",
    "FORMALITIES",
    "AWAITING_INSTRUCTOR",
    "AWAITING_FIRST_LESSON",
    "ACTIVE_PRACTICE",
    "EXAM_READY",
    "AFTER_FAILED_EXAM",
    "FINISHED",
    "SUSPENDED_OR_CANCELLED",
)

STAGES_BY_CODE = {stage.code: stage for stage in STAGES}
STAGE_CODES = frozenset(STAGES_BY_CODE)


def resolve_stage_code(raw_value) -> str | None:
    """The drill-down parameter, accepted only when it names a real stage."""

    if not raw_value:
        return None
    code = str(raw_value).strip().upper()
    return code if code in STAGE_CODES else None


_window_start = partial(month_window_start, months=WINDOW_MONTHS)


def annotate_pipeline_stage(queryset):
    """Attach the stage, and the moment the course entered it, to every row.

    Two `CASE` expressions over the same ordered conditions, so the stage and its
    clock can never disagree about which branch a row took.
    """

    completed_lesson = DrivingLesson.objects.filter(
        enrollment=OuterRef("pk"),
        status=DrivingLessonStatus.COMPLETED,
    )
    state_exam = CourseExam.objects.filter(
        enrollment=OuterRef("pk"),
        kind=CourseExamKind.STATE,
    )

    queryset = queryset.annotate(
        has_failed_state_exam=Exists(state_exam.filter(status=CourseExamStatus.FAILED)),
        has_passed_state_exam=Exists(state_exam.filter(status=CourseExamStatus.PASSED)),
        failed_exam_at=Subquery(
            state_exam.filter(status=CourseExamStatus.FAILED)
            .order_by("-scheduled_at")
            .values("scheduled_at")[:1]
        ),
        first_lesson_at=Subquery(completed_lesson.order_by("starts_at").values("starts_at")[:1]),
        paid_at=F("payment__paid_at"),
    )

    return queryset.annotate(
        **{
            STAGE_ANNOTATION: Case(
                *(When(stage.condition, then=Value(stage.code)) for stage in STAGES),
                default=Value(UNKNOWN_STAGE),
            )
        },
        pipeline_entered_at=Case(
            # Every stage gets a branch, including one with no clock at all.
            # Dropping those branches would shift the ones after them: a stage
            # without a stamp would fall through and be handed the timestamp of
            # the next condition that happened to match.
            *(
                When(
                    stage.condition,
                    then=F(stage.entry_field) if stage.entry_field else Value(None),
                )
                for stage in STAGES
            ),
            default=Value(None),
            output_field=DateTimeField(),
        ),
    )


def apply_pipeline_stage_filter(queryset, stage_code: str | None):
    """The drill-down, using the very expression the report counted with."""

    if not stage_code:
        return queryset
    return annotate_pipeline_stage(queryset).filter(**{STAGE_ANNOTATION: stage_code})


def pipeline_scope(membership, *, window_start: date):
    """Live courses whatever their age, closed ones for a year back.

    Narrowed to the reader's reach, like every other report in this module.
    """

    return visible_enrollments(
        CourseEnrollment.objects.filter(school=membership.school).filter(
            Q(closed_at__isnull=True) | Q(closed_at__date__gte=window_start)
        ),
        membership,
    )


def _days_between(entered_at, now) -> int | None:
    if entered_at is None:
        return None
    return max(0, (now - entered_at).days)


def build_student_pipeline(membership, *, now=None) -> dict:
    now = now or timezone.now()
    today = timezone.localtime(now).date()
    window_start = _window_start(today)

    rows = annotate_pipeline_stage(
        pipeline_scope(membership, window_start=window_start)
    ).values_list(STAGE_ANNOTATION, "pipeline_entered_at")

    ages: dict[str, list[int]] = {code: [] for code in STAGE_CODES}
    counts: dict[str, int] = dict.fromkeys(STAGE_CODES, 0)
    unclassified = 0

    for stage_code, entered_at in rows:
        if stage_code not in counts:
            # Cannot happen while the last stage is an always-true condition.
            # Counted rather than dropped, because a pipeline that silently
            # loses rows reads as a school with fewer students than it has.
            unclassified += 1
            continue
        counts[stage_code] += 1
        days = _days_between(entered_at, now)
        if days is not None:
            ages[stage_code].append(days)

    stages = []
    for code in STAGE_DISPLAY_ORDER:
        stage = STAGES_BY_CODE[code]
        measured = ages[code]
        overdue = stage.overdue_days
        stages.append(
            {
                "stage": code,
                "label": stage.label,
                "count": counts[code],
                # None, not zero: "no course here has a start date we know" and
                # "every course here arrived today" are different answers.
                "medianDaysInStage": round(median(measured)) if measured else None,
                "overdueDays": overdue,
                "overdueCount": (
                    sum(1 for days in measured if days > overdue) if overdue is not None else 0
                ),
                "measuredCount": len(measured),
            }
        )

    return {
        "windowFrom": window_start,
        "windowTo": today,
        "stages": stages,
        "totalCount": sum(counts.values()) + unclassified,
        "unclassifiedCount": unclassified,
    }
