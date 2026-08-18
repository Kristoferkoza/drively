from apps.common.db_scope import set_current_user

from ..models import CourseEnrollment, CourseEnrollmentStatus

STUDENT_PRICING_COURSE_STATUSES = (
    CourseEnrollmentStatus.ACTIVE,
    CourseEnrollmentStatus.INACTIVE,
)


def user_has_school_course(*, user, school) -> bool:
    if not user or not user.is_authenticated:
        return False

    # Reached from the public school page, where nothing has established a
    # scope yet, so without this the answer is always False and a school's own
    # student is quoted the visitor price (L26-SEC-09).
    set_current_user(user.pk)
    return CourseEnrollment.objects.filter(
        user=user,
        school=school,
        status__in=STUDENT_PRICING_COURSE_STATUSES,
    ).exists()
