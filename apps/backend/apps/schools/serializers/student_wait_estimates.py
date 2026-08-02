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


# The thresholds live here and nowhere else (L26-HYG-16). The queue screen also
# reports how many students are waiting long, which is a question about the whole
# queue rather than the page on screen, so a second caller counts them over the
# filtered set. Two copies of these numbers would answer differently the first
# time one of them moved, and the tile is the copy nobody would check.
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
