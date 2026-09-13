from ..models import CourseInstallment


def get_enrollment_installments(enrollment):
    """The instalment schedule agreed on one course."""

    return CourseInstallment.objects.filter(enrollment=enrollment)
