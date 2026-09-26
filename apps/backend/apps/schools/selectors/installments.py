from django.db.models import Q

from ..models import CourseInstallment


def unpaid_installment_q(prefix=""):
    return Q(**{f"{prefix}paid_at__isnull": True})


# Unpaid and due before today: the schedule, the ageing report and the booking
# warning all read this one rule, in the query or on a loaded row.
def overdue_installment_q(today):
    return unpaid_installment_q() & Q(due_on__lt=today)


def installment_is_overdue(installment, today):
    return not installment.is_paid and installment.due_on < today


def get_enrollment_installments(enrollment):
    """The instalment schedule agreed on one course."""

    return CourseInstallment.objects.filter(enrollment=enrollment)
