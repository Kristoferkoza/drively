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


def get_enrollment_waiting_days(enrollment) -> int:
    if enrollment.started_at is None:
        return 0
    return max((timezone.localdate() - enrollment.started_at).days, 0)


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
    instructor_active_students_count = (
        CourseEnrollment.objects.filter(
            school=enrollment.school,
            status=CourseEnrollmentStatus.ACTIVE,
        )
        .filter(
            Q(instructor_name=get_user_display_name(preferred_instructor.user))
            | Q(preferred_instructor=preferred_instructor, assigned_instructor__isnull=False)
        )
        .count()
    )

    if waiting_days >= 21 or queue_position >= 6 or instructor_active_students_count >= 10:
        return SchoolStudentWaitEstimate(
            level="VERY_LONG",
            label="Bardzo długie oczekiwanie",
            description=(
                "Kursant długo czeka lub ma wielu kursantów przed sobą. Warto "
                "zaproponować alternatywnego instruktora."
            ),
            queuePosition=queue_position,
            waitingStudentsCount=waiting_students_count,
            instructorActiveStudentsCount=instructor_active_students_count,
        )

    if waiting_days >= 14 or queue_position >= 4 or instructor_active_students_count >= 7:
        return SchoolStudentWaitEstimate(
            level="LONG",
            label="Długie oczekiwanie",
            description=(
                "Szacowanie wskazuje podwyższone ryzyko oczekiwania powyżej dwóch "
                "tygodni. Warto sprawdzić obciążenie preferowanego instruktora."
            ),
            queuePosition=queue_position,
            waitingStudentsCount=waiting_students_count,
            instructorActiveStudentsCount=instructor_active_students_count,
        )

    if waiting_days >= 7 or queue_position >= 2 or instructor_active_students_count >= 4:
        return SchoolStudentWaitEstimate(
            level="MEDIUM",
            label="Średnie oczekiwanie",
            description=(
                "Kursant jest w aktywnej kolejce do preferowanego instruktora. "
                "Na razie wystarczy monitorować kolejkę."
            ),
            queuePosition=queue_position,
            waitingStudentsCount=waiting_students_count,
            instructorActiveStudentsCount=instructor_active_students_count,
        )

    return SchoolStudentWaitEstimate(
        level="SHORT",
        label="Krótkie oczekiwanie",
        description=(
            "Kolejka do preferowanego instruktora jest krótka, więc przypisanie "
            "powinno być możliwe bez pilnej interwencji."
        ),
        queuePosition=queue_position,
        waitingStudentsCount=waiting_students_count,
        instructorActiveStudentsCount=instructor_active_students_count,
    )
