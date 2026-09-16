from dataclasses import dataclass

from django.db.models import Q
from django.utils import timezone

from ..models import CourseEnrollment, CourseEnrollmentStatus
from ..presenters.users import get_user_display_name


@dataclass(frozen=True)
class SchoolStudentWaitEstimate:
    level: str
    label: str
    description: str
    queuePosition: int | None
    waitingStudentsCount: int
    instructorActiveStudentsCount: int | None


# The thresholds live here and nowhere else: the queue screen counts the long
# waits over the whole filtered set rather than the page, and a second copy of
# these numbers would be the one nobody checks when it drifts.
LONG_WAIT_LEVELS = frozenset({"LONG", "VERY_LONG"})

_LEVEL_COPY = {
    "VERY_LONG": (
        "Bardzo długie oczekiwanie",
        "Kursant długo czeka lub ma wielu kursantów przed sobą. Warto "
        "zaproponować alternatywnego instruktora.",
    ),
    "LONG": (
        "Długie oczekiwanie",
        "Szacowanie wskazuje podwyższone ryzyko oczekiwania powyżej dwóch "
        "tygodni. Warto sprawdzić obciążenie preferowanego instruktora.",
    ),
    "MEDIUM": (
        "Średnie oczekiwanie",
        "Kursant jest w aktywnej kolejce do preferowanego instruktora. "
        "Na razie wystarczy monitorować kolejkę.",
    ),
    "SHORT": (
        "Krótkie oczekiwanie",
        "Kolejka do preferowanego instruktora jest krótka, więc przypisanie "
        "powinno być możliwe bez pilnej interwencji.",
    ),
}


def classify_wait_estimate_level(
    *,
    waiting_days: int,
    queue_position: int,
    instructor_active_students_count: int,
) -> str:
    if waiting_days >= 21 or queue_position >= 6 or instructor_active_students_count >= 10:
        return "VERY_LONG"
    if waiting_days >= 14 or queue_position >= 4 or instructor_active_students_count >= 7:
        return "LONG"
    if waiting_days >= 7 or queue_position >= 2 or instructor_active_students_count >= 4:
        return "MEDIUM"
    return "SHORT"


def get_enrollment_waiting_days(enrollment) -> int:
    if enrollment.started_at is None:
        return 0
    return max((timezone.localdate() - enrollment.started_at).days, 0)


def get_instructor_active_students_count(school, preferred_instructor) -> int:
    return (
        CourseEnrollment.objects.filter(
            school=school,
            status=CourseEnrollmentStatus.ACTIVE,
        )
        .filter(
            Q(instructor_name=get_user_display_name(preferred_instructor.user))
            | Q(preferred_instructor=preferred_instructor, assigned_instructor__isnull=False)
        )
        .count()
    )


def get_instructor_active_students_counts(instructors) -> dict[int, int]:
    """Batched `get_instructor_active_students_count`, one query for many instructors.

    Keyed by membership id. The name branch stays a string comparison because a course may carry a typed instructor name instead of pointing at the membership.
    """
    instructors = list(instructors)
    names = {instructor.id: get_user_display_name(instructor.user) for instructor in instructors}
    if not names:
        return {}

    rows = list(
        CourseEnrollment.objects.filter(
            school_id__in={instructor.school_id for instructor in instructors},
            status=CourseEnrollmentStatus.ACTIVE,
        )
        .filter(
            Q(instructor_name__in=[name for name in names.values() if name])
            | Q(preferred_instructor_id__in=names, assigned_instructor__isnull=False)
        )
        .values_list(
            "school_id",
            "instructor_name",
            "preferred_instructor_id",
            "assigned_instructor_id",
        )
    )

    return {
        instructor.id: sum(
            1
            for school_id, instructor_name, preferred_id, assigned_id in rows
            if school_id == instructor.school_id
            and (
                (names[instructor.id] and instructor_name == names[instructor.id])
                or (preferred_id == instructor.id and assigned_id is not None)
            )
        )
        for instructor in instructors
    }


def build_school_student_wait_estimate(enrollment) -> SchoolStudentWaitEstimate:
    preferred_instructor = getattr(enrollment, "preferred_instructor", None)
    waiting_days = get_enrollment_waiting_days(enrollment)

    if enrollment.assigned_instructor_id or enrollment.instructor_name:
        return SchoolStudentWaitEstimate(
            level="ASSIGNED",
            label="Instruktor przypisany",
            description="Kursant ma już faktycznie przypisanego instruktora.",
            queuePosition=None,
            waitingStudentsCount=0,
            instructorActiveStudentsCount=None,
        )

    if preferred_instructor is None:
        return SchoolStudentWaitEstimate(
            level="UNKNOWN",
            label="Do decyzji biura",
            description=(
                "Kursant nie wskazał preferowanego instruktora, więc czas oczekiwania "
                "zależy od ręcznego przypisania przez szkołę."
            ),
            queuePosition=None,
            waitingStudentsCount=0,
            instructorActiveStudentsCount=None,
        )

    waiting_queryset = CourseEnrollment.objects.filter(
        school=enrollment.school,
        status=CourseEnrollmentStatus.ACTIVE,
        assigned_instructor__isnull=True,
        instructor_name="",
        preferred_instructor=preferred_instructor,
    )
    waiting_students_count = waiting_queryset.count()
    older_waiting_students_count = waiting_queryset.filter(
        Q(started_at__lt=enrollment.started_at)
        | Q(started_at=enrollment.started_at, created_at__lt=enrollment.created_at)
        | Q(
            started_at=enrollment.started_at,
            created_at=enrollment.created_at,
            id__lt=enrollment.id,
        )
    ).count()
    queue_position = older_waiting_students_count + 1
    instructor_active_students_count = get_instructor_active_students_count(
        enrollment.school,
        preferred_instructor,
    )

    level = classify_wait_estimate_level(
        waiting_days=waiting_days,
        queue_position=queue_position,
        instructor_active_students_count=instructor_active_students_count,
    )
    label, description = _LEVEL_COPY[level]

    return SchoolStudentWaitEstimate(
        level=level,
        label=label,
        description=description,
        queuePosition=queue_position,
        waitingStudentsCount=waiting_students_count,
        instructorActiveStudentsCount=instructor_active_students_count,
    )


def _waiting_queues(enrollments) -> dict[tuple[int, int], list[tuple]]:
    """Every queue the given courses sit in, one query, keyed by school and preferred instructor."""
    keys = {
        (enrollment.school_id, enrollment.preferred_instructor_id) for enrollment in enrollments
    }
    rows = CourseEnrollment.objects.filter(
        school_id__in={school_id for school_id, _ in keys},
        preferred_instructor_id__in={instructor_id for _, instructor_id in keys},
        status=CourseEnrollmentStatus.ACTIVE,
        assigned_instructor__isnull=True,
        instructor_name="",
    ).values_list("school_id", "preferred_instructor_id", "started_at", "created_at", "id")

    queues: dict[tuple[int, int], list[tuple]] = {key: [] for key in keys}
    for school_id, instructor_id, started_at, created_at, enrollment_id in rows:
        queue = queues.get((school_id, instructor_id))
        if queue is not None:
            queue.append((started_at, created_at, enrollment_id))
    for queue in queues.values():
        queue.sort()
    return queues


def build_school_student_wait_estimates(enrollments) -> dict[int, SchoolStudentWaitEstimate]:
    """Batched `build_school_student_wait_estimate`, a fixed number of queries for a page.

    A position counts within the school's whole queue rather than within the page, so the queues are read once per preferred instructor instead of once per learner.
    """
    enrollments = list(enrollments)
    queued = [
        enrollment
        for enrollment in enrollments
        if enrollment.preferred_instructor_id
        and not (enrollment.assigned_instructor_id or enrollment.instructor_name)
    ]
    queued_ids = {enrollment.id for enrollment in queued}
    # Everything else answers from the course alone, so the single builder costs
    # no query for those rows.
    estimates = {
        enrollment.id: build_school_student_wait_estimate(enrollment)
        for enrollment in enrollments
        if enrollment.id not in queued_ids
    }
    if not queued:
        return estimates

    active_counts = get_instructor_active_students_counts(
        {
            enrollment.preferred_instructor_id: enrollment.preferred_instructor
            for enrollment in queued
        }.values()
    )
    queues = _waiting_queues(queued)

    for enrollment in queued:
        queue = queues[(enrollment.school_id, enrollment.preferred_instructor_id)]
        # The same order the single estimate counts "older" by: start date, then
        # creation, then id.
        own_key = (enrollment.started_at, enrollment.created_at, enrollment.id)
        queue_position = sum(1 for key in queue if key < own_key) + 1
        instructor_active_students_count = active_counts.get(enrollment.preferred_instructor_id, 0)

        level = classify_wait_estimate_level(
            waiting_days=get_enrollment_waiting_days(enrollment),
            queue_position=queue_position,
            instructor_active_students_count=instructor_active_students_count,
        )
        label, description = _LEVEL_COPY[level]
        estimates[enrollment.id] = SchoolStudentWaitEstimate(
            level=level,
            label=label,
            description=description,
            queuePosition=queue_position,
            waitingStudentsCount=len(queue),
            instructorActiveStudentsCount=instructor_active_students_count,
        )

    return estimates
