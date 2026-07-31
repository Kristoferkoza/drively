"""From an inquiry to the state exam, and who stopped on the way (L26-AN-07).

The discovery funnel (L26-AN-04) ends where the money arrives. This one starts
roughly there and follows the school's own people: enrolled, drove, sat the
exam - or stopped.

Two open questions from the spec are answered here, and both answers are "the
state we already keep is enough":

* **stages from statuses, not from a new event model.** An enrolment knows when
  it started, a lesson knows when it was completed and an exam knows whether it
  was taken. A parallel table of stage events would have to be written by the
  same code paths that already write those rows, and would then be able to
  disagree with them - which is the only thing it could add.
* **churn from the closure reason, not from a new field.** `L26-KUR-03` already
  records why a course stopped, with completion and interruption as two values
  of one field. Interrupted *is* churn; a second column would be the same fact
  written twice.

The stages after the enrolment are a **cohort**: the same people, counted as
they progress. The inquiry stage is not - a lead has no account, so it cannot be
followed into an enrolment. It is reported as its own count and labelled as such
rather than pretended into the cohort.
"""

from datetime import timedelta

from django.db.models import Count, Exists, OuterRef, Q
from django.utils import timezone

from ..models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    DrivingLesson,
    DrivingLessonStatus,
    StudentLead,
)

# A year, because the path this measures is a year long. A thirty-day window
# would show every cohort collapsing at the exam and the collapse would be the
# calendar, not the school.
DEFAULT_WINDOW_DAYS = 365
MAX_WINDOW_DAYS = 1095


def resolve_window_days(raw_value) -> int:
    try:
        days = int(raw_value)
    except (TypeError, ValueError):
        return DEFAULT_WINDOW_DAYS
    return max(1, min(days, MAX_WINDOW_DAYS))


def _cohort(school, since):
    """Enrolments started in the window, annotated with how far they got."""
    completed_lesson = DrivingLesson.objects.filter(
        enrollment=OuterRef("pk"),
        status=DrivingLessonStatus.COMPLETED,
    )
    # Taken, not scheduled: a date in the diary is not an exam somebody sat.
    taken_state_exam = CourseExam.objects.filter(
        enrollment=OuterRef("pk"),
        kind=CourseExamKind.STATE,
        status__in=(CourseExamStatus.PASSED, CourseExamStatus.FAILED),
    )
    return CourseEnrollment.objects.filter(
        school=school,
        created_at__gte=since,
    ).annotate(
        has_driven=Exists(completed_lesson),
        has_sat_exam=Exists(taken_state_exam),
    )


def build_training_funnel(school, *, window_days=DEFAULT_WINDOW_DAYS) -> dict:
    since = timezone.now() - timedelta(days=window_days)
    cohort = _cohort(school, since)

    totals = cohort.aggregate(
        enrolled=Count("id"),
        drove=Count("id", filter=Q(has_driven=True)),
        sat_exam=Count("id", filter=Q(has_sat_exam=True)),
        interrupted=Count("id", filter=Q(closure_reason=CourseClosureReason.INTERRUPTED)),
        interrupted_before_first_lesson=Count(
            "id",
            filter=Q(
                closure_reason=CourseClosureReason.INTERRUPTED,
                has_driven=False,
            ),
        ),
    )

    inquiries = StudentLead.objects.filter(school=school, created_at__gte=since).count()

    steps = [
        # Public traffic: somebody with no account asking a question. It cannot
        # be followed into the cohort below, and saying so is the honest way to
        # put it next to steps that can.
        {"step": "INQUIRY", "label": "Zapytanie", "people": inquiries, "isCohort": False},
        {"step": "ENROLLED", "label": "Zapis", "people": totals["enrolled"], "isCohort": True},
        {
            "step": "FIRST_LESSON",
            "label": "Pierwsza jazda",
            "people": totals["drove"],
            "isCohort": True,
        },
        {
            "step": "STATE_EXAM",
            "label": "Egzamin państwowy",
            "people": totals["sat_exam"],
            "isCohort": True,
        },
    ]

    # Only inside the cohort. A share of the inquiries would divide people who
    # can be followed by people who cannot, which is a number about nothing.
    for index, step in enumerate(steps):
        previous = steps[index - 1] if index else None
        step["conversionFromPrevious"] = (
            round(step["people"] * 100 / previous["people"])
            if previous and previous["isCohort"] and step["isCohort"] and previous["people"]
            else None
        )

    enrolled = totals["enrolled"]
    return {
        "windowDays": window_days,
        "steps": steps,
        "churn": {
            "interrupted": totals["interrupted"],
            "interruptedBeforeFirstLesson": totals["interrupted_before_first_lesson"],
            # None, not zero: with nobody enrolled there is no rate to state.
            "rate": round(totals["interrupted"] * 100 / enrolled) if enrolled else None,
        },
        "isMeasured": bool(enrolled or inquiries),
    }
