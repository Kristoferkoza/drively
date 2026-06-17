from ..models import CourseEnrollment, CourseEnrollmentStatus


STUDENT_PRICING_COURSE_STATUSES = (
    CourseEnrollmentStatus.ACTIVE,
    CourseEnrollmentStatus.INACTIVE,
)


def user_has_school_course(*, user, school) -> bool:
    if not user or not user.is_authenticated:
        return False

    return CourseEnrollment.objects.filter(
        user=user,
        school=school,
        status__in=STUDENT_PRICING_COURSE_STATUSES,
    ).exists()
